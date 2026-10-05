from django.db import models
from apps.companies.models import Company, Currency, ExchangeRate
from apps.contracts.models import Contract


class Invoice(models.Model):
    """
    Recibo o Cuenta por Cobrar emitida periódicamente al inquilino.
    """
    class InvoiceStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pendiente por Pagar'
        PARTIALLY_PAID = 'PARTIALLY_PAID', 'Pagado Parcialmente'
        PAID = 'PAID', 'Pagado Totalmente'
        OVERDUE = 'OVERDUE', 'Vencido'
        CANCELLED = 'CANCELLED', 'Anulado'

    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name='invoices', 
        verbose_name="Empresa"
    )
    contract = models.ForeignKey(
        Contract, 
        on_delete=models.PROTECT, 
        related_name='invoices', 
        verbose_name="Contrato Asociado"
    )
    invoice_number = models.CharField(
        max_length=50, 
        unique=True, 
        verbose_name="Número de Factura / Recibo"
    )
    issue_date = models.DateField(verbose_name="Fecha de Emisión")
    due_date = models.DateField(verbose_name="Fecha de Vencimiento")
    currency = models.ForeignKey(
        Currency, 
        on_delete=models.PROTECT, 
        related_name='invoices', 
        verbose_name="Moneda de Cobro"
    )
    
    # Subtotales
    rent_subtotal = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00, verbose_name="Subtotal Canon"
    )
    maintenance_subtotal = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00, verbose_name="Subtotal Mantenimiento"
    )
    surveillance_subtotal = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00, verbose_name="Subtotal Vigilancia"
    )
    late_fee_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=0.00, verbose_name="Recargo por Mora"
    )
    
    total_amount = models.DecimalField(
        max_digits=12, decimal_places=2, verbose_name="Monto Total a Pagar"
    )
    balance_due = models.DecimalField(
        max_digits=12, decimal_places=2, verbose_name="Saldo Pendiente"
    )
    status = models.CharField(
        max_length=20, 
        choices=InvoiceStatus.choices, 
        default=InvoiceStatus.PENDING, 
        verbose_name="Estado de Pago"
    )

    class Meta:
        verbose_name = "Factura / Recibo de Cobro"
        verbose_name_plural = "Facturas / Recibos de Cobro"
        ordering = ['-issue_date']

    def __str__(self):
        return f"Factura #{self.invoice_number} - {self.contract.tenant.business_name} ({self.get_status_display()})"


class InvoiceDetail(models.Model):
    """
    Desglose ítem por ítem del contenido de una factura.
    """
    invoice = models.ForeignKey(
        Invoice, 
        on_delete=models.CASCADE, 
        related_name='details', 
        verbose_name="Factura"
    )
    concept = models.CharField(
        max_length=200, 
        verbose_name="Concepto / Descripción (ej. Canon de Arrendamiento Mes Octubre 2026)"
    )
    amount = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        verbose_name="Monto del Ítem"
    )

    class Meta:
        verbose_name = "Detalle de Factura"
        verbose_name_plural = "Detalles de Factura"

    def __str__(self):
        return f"{self.concept}: {self.amount}"


class Payment(models.Model):
    """
    Registro de pagos recibidos por parte de los arrendatarios.
    """
    class PaymentMethod(models.TextChoices):
        BANK_TRANSFER = 'BANK_TRANSFER', 'Transferencia Bancaria'
        CASH = 'CASH', 'Efectivo'
        MOBILE_PAYMENT = 'MOBILE_PAYMENT', 'Pago Móvil / Zelle'
        CREDIT_CARD = 'CREDIT_CARD', 'Tarjeta de Crédito / Débito'

    invoice = models.ForeignKey(
        Invoice, 
        on_delete=models.PROTECT, 
        related_name='payments', 
        verbose_name="Factura / Recibo"
    )
    payment_method = models.CharField(
        max_length=20, 
        choices=PaymentMethod.choices, 
        verbose_name="Método de Pago"
    )
    amount_paid = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        verbose_name="Monto Pagado en Moneda de Pago"
    )
    currency = models.ForeignKey(
        Currency, 
        on_delete=models.PROTECT, 
        related_name='payments', 
        verbose_name="Moneda del Pago"
    )
    exchange_rate = models.ForeignKey(
        ExchangeRate, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        verbose_name="Tasa de Cambio Aplicada"
    )
    reference_number = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        verbose_name="Número de Referencia / Transacción"
    )
    payment_date = models.DateField(verbose_name="Fecha de Realización del Pago")
    receipt_voucher = models.FileField(
        upload_to='payments/vouchers/', 
        blank=True, 
        null=True, 
        verbose_name="Comprobante de Pago Adjunto"
    )
    is_verified = models.BooleanField(
        default=False, 
        verbose_name="¿Pago Verificado / Aprobado por Administración?"
    )

    class Meta:
        verbose_name = "Registro de Pago"
        verbose_name_plural = "Registros de Pagos"

    def __str__(self):
        return f"Pago de {self.amount_paid} {self.currency.code} para Factura #{self.invoice.invoice_number}"