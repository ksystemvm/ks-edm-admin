from django.db import models
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.db.models import Sum, F
from django.core.exceptions import ValidationError
from decimal import Decimal
from register import models as r

# --- MODELOS DE CONFIGURACIÓN ---

class ChargeConcept(models.Model):
    """ Ej: Canon, Vigilancia, Servicios, Mora """
    name = models.CharField(max_length=50)
    is_penalty = models.BooleanField(default=False, help_text="Si es True, el sistema lo trata como Mora")

    def __str__(self):
        return self.name

class CategoryOperations(models.Model):
    """ Ej: Transferencia, Efectivo, Zelle (Ingresos) o Reparaciones (Egresos) """
    OPERATION_TYPE_CHOICE = (('INCOME', 'Ingreso'), ('EXPENSES', 'Egreso'))
    category = models.CharField(max_length=30)
    operation_type = models.CharField(max_length=15, choices=OPERATION_TYPE_CHOICE)
    
    def __str__(self):
        return self.category

# --- MODELOS PRINCIPALES ---

class Rental(models.Model):
    tenant = models.ForeignKey(r.Tenant, on_delete=models.RESTRICT, related_name="rental_tenant")
    property = models.ForeignKey(r.Property, on_delete=models.RESTRICT, related_name="rental_property")
    date_entry = models.DateField()
    date_discharge = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.property} - {self.tenant.company_name}"

class RentalDetail(models.Model):
    """
    Representa el MES DE COBRO (La Factura Global).
    El 'amount_total' es la suma de sus cargos (Canon + Servicios + Vigilancia...).
    El 'pending_amount' inicia igual al total y baja con los pagos.
    """
    rental = models.ForeignKey(Rental, on_delete=models.CASCADE, related_name="rental_details")
    period = models.CharField(max_length=7) # YYYY-MM
    
    # Montos en la MONEDA DE REFERENCIA DEL CONTRATO (Generalmente USD)
    total_amount = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    pending_amount = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    
    is_closed = models.BooleanField(default=False) # True si pending_amount llega a 0
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('rental', 'period')

    def calculate_totals(self):
        """ Recalcula el total basado en los cargos hijos """
        total = self.charges.aggregate(Sum('amount'))['amount__sum'] or 0
        paid = self.total_amount - self.pending_amount # Lo que ya se pagó
        
        self.total_amount = total
        self.pending_amount = total - paid
        
        if self.pending_amount <= 0:
            self.pending_amount = 0
            self.is_closed = True
        else:
            self.is_closed = False
        self.save()

class RentalCharge(models.Model):
    """
    Desglose:
    - Periodo 2024-02:
        1. Canon: $100
        2. Vigilancia: $20
        3. Mora: $5 (se crea sola si paga tarde)
    """
    rental_detail = models.ForeignKey(RentalDetail, on_delete=models.CASCADE, related_name="charges")
    concept = models.ForeignKey(ChargeConcept, on_delete=models.RESTRICT)
    amount = models.DecimalField(max_digits=10, decimal_places=2, help_text="Monto en divisa base")
    
    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Al guardar un cargo, actualizamos el total del mes padre
        self.rental_detail.calculate_totals()

class Operations(models.Model):
    rental = models.ForeignKey(Rental, on_delete=models.RESTRICT, related_name="operations")
    category = models.ForeignKey(CategoryOperations, on_delete=models.RESTRICT)
    
    # Fechas
    operation_datetime = models.DateTimeField(auto_now_add=True) # Cuándo se registró en sistema
    payment_date = models.DateField(help_text="Fecha real de la transferencia/pago") 
    
    # Moneda y Conversión
    currency = models.ForeignKey(r.Currency, on_delete=models.RESTRICT)
    amount_original = models.DecimalField(max_digits=20, decimal_places=2, help_text="Monto en la moneda de pago (ej: 3600 Bs)")
    exchange_rate = models.DecimalField(max_digits=20, decimal_places=8, default=1, help_text="Tasa usada ese día (ej: 36.50)")
    amount_ref = models.DecimalField(max_digits=20, decimal_places=2, help_text="Monto convertido a divisa base (ej: $100)")

    target_period = models.CharField(max_length=7, blank=True, null=True)
    serie = models.CharField(max_length=10, blank=True)
    number = models.CharField(max_length=20, blank=True)

    def save(self, *args, **kwargs):
        # 1. Calculamos el monto en divisa base (Si pago en Bs, convierto de USD a Bs)
        if self.exchange_rate > 0:
            self.amount_ref = self.amount_original / self.exchange_rate
        else:
            self.amount_ref = self.amount_original

        # 2. Validamos Mora antes de procesar
        if self.category.operation_type == 'INCOME' and self.target_period:
             self.check_and_apply_penalty()

        super().save(*args, **kwargs)

    def check_and_apply_penalty(self):
        """ Aplica 5% de mora si el pago es después del día 15 """
        if self.payment_date.day > 15:
            # Buscar el detalle del mes
            detail = RentalDetail.objects.filter(rental=self.rental, period=self.target_period).first()
            
            if detail:
                # Verificar si ya existe un cargo de Mora para no cobrarlo doble
                mora_concept = ChargeConcept.objects.filter(is_penalty=True).first()
                if mora_concept and not detail.charges.filter(concept=mora_concept).exists():
                    
                    # CÁLCULO: 5% del saldo adeudado
                    penalty_amount = detail.pending_amount * Decimal('0.05')
                    
                    if penalty_amount > 0:
                        RentalCharge.objects.create(
                            rental_detail=detail,
                            concept=mora_concept,
                            amount=penalty_amount
                        )
                        # OJO: Al crear el charge, el detail.pending_amount sube automáticamente
                        # por el método save() del RentalCharge.

@receiver(post_save, sender=Operations)
def update_balance_after_payment(sender, instance, created, **kwargs):
    """ Descuenta el pago del saldo pendiente """
    if created and instance.category.operation_type == 'INCOME':
        period = instance.target_period or instance.payment_date.strftime('%Y-%m')
        
        detail = RentalDetail.objects.filter(
            rental=instance.rental, 
            period=period
        ).first()

        if detail:
            # Descontamos usando el monto convertido (amount_ref)
            detail.pending_amount = F('pending_amount') - instance.amount_ref
            detail.save()
            
            # Re-verificamos si se cerró (por flotantes)
            detail.refresh_from_db()
            if detail.pending_amount <= 0.05: # Margen de error por decimales
                detail.pending_amount = 0
                detail.is_closed = True
                detail.save()