from django.db import models
from django.core.exceptions import ValidationError
from apps.companies.models import Company, Currency
from apps.register.models import Tenant
from apps.building.models import Property


class Contract(models.Model):
    """
    Modelo que gestiona el contrato de arrendamiento entre la empresa y el inquilino.
    """
    class ContractStatus(models.TextChoices):
        DRAFT = 'DRAFT', 'Borrador'
        ACTIVE = 'ACTIVE', 'Activo'
        EXPIRED = 'EXPIRED', 'Vencido'
        TERMINATED = 'TERMINATED', 'Rescindido / Cancelado'

    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name='contracts', 
        verbose_name="Empresa Administradora"
    )
    tenant = models.ForeignKey(
        Tenant, 
        on_delete=models.PROTECT, 
        related_name='contracts', 
        verbose_name="Arrendatario / Inquilino"
    )
    properties = models.ForeignKey(
        Property, 
        on_delete=models.PROTECT, 
        related_name='contracts', 
        verbose_name="Propiedad / Local"
    )
    contract_number = models.CharField(
        max_length=50, 
        unique=True, 
        verbose_name="Número / Correlativo de Contrato"
    )
    currency = models.ForeignKey(
        Currency, 
        on_delete=models.PROTECT, 
        related_name='contracts', 
        verbose_name="Moneda del Contrato"
    )
    start_date = models.DateField(verbose_name="Fecha de Inicio")
    end_date = models.DateField(verbose_name="Fecha de Finalización")
    rent_amount = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        verbose_name="Monto del Canon Mensual Acordado"
    )
    maintenance_fee = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Monto de Condominio / Mantenimiento Mensual"
    )
    surveillance_fee = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Monto de Vigilancia Mensual"
    )
    security_deposit = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Depósito de Garantía Recibido"
    )
    status = models.CharField(
        max_length=20, 
        choices=ContractStatus.choices, 
        default=ContractStatus.DRAFT, 
        verbose_name="Estado del Contrato"
    )
    terms_and_conditions = models.TextField(
        blank=True, 
        null=True, 
        verbose_name="Cláusulas y Condiciones Particulares"
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Fecha de Registro")

    class Meta:
        db_table = "contracts"
        verbose_name = "Contrato de Arrendamiento"
        verbose_name_plural = "Contratos de Arrendamiento"
        ordering = ['-created_at']

    def __str__(self):
        return f"Contrato #{self.contract_number} - {self.tenant.business_name} ({self.properties.code})"

    def clean(self):
        """Validaciones de fechas del contrato."""
        if self.start_date and self.end_date and self.start_date >= self.end_date:
            raise ValidationError("La fecha de inicio debe ser anterior a la fecha de finalización.")

    @property
    def total_monthly_amount(self):
        """Calcula el costo total cobrado mensualmente según el contrato."""
        return self.rent_amount + self.maintenance_fee + self.surveillance_fee