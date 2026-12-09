from datetime import date
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models, transaction

from config.models import CompanyScopedModel
from apps.companies.models import Company, Currency
from apps.register.models import Tenant
from apps.building.models import Property, PriceType


class ContractStatus(models.TextChoices):
    DRAFT = 'DRAFT', 'Borrador'
    ACTIVE = 'ACTIVE', 'Activo'
    EXPIRED = 'EXPIRED', 'Vencido'
    TERMINATED = 'TERMINATED', 'Rescindido / Revocado'


class Contract(CompanyScopedModel):
    """
    Gestiona el contrato de arrendamiento entre la empresa y el inquilino.
    Política fija: vigencia hasta el 31 de diciembre del año de inicio y renovación manual.
    """
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.PROTECT,
        related_name='contracts',
        verbose_name="Arrendatario / Inquilino"
    )
    property_unit = models.ForeignKey(
        Property,
        on_delete=models.PROTECT,
        related_name='contracts',
        verbose_name="Propiedad / Local"
    )
    renewed_from = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='renewals',
        verbose_name="Contrato Anterior (Renovación)"
    )
    contract_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Número / Correlativo de Contrato",
        help_text="Formato automático: AAAA/MM/0001 basado en la fecha de inicio."
    )
    start_date = models.DateField(verbose_name="Fecha de Inicio")
    end_date = models.DateField(
        blank=True,
        verbose_name="Fecha de Finalización",
        help_text="Se asigna automáticamente al 31 de diciembre del año de inicio."
    )

    # Depósito de Garantía por Daños
    security_deposit = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Depósito de Garantía por Daños"
    )
    security_deposit_currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='contract_deposits',
        verbose_name="Moneda del Depósito de Garantía"
    )
    security_deposit_paid = models.BooleanField(
        default=False,
        verbose_name="¿Depósito de Garantía Pagado?"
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

    # Auditoría de creación y revocación
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contracts_created',
        verbose_name="Registrado por"
    )
    terminated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='contracts_terminated',
        verbose_name="Revocado / Rescindido por"
    )
    terminated_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Fecha de Revocación"
    )
    termination_reason = models.TextField(
        blank=True,
        null=True,
        verbose_name="Motivo de Revocación / Incumplimiento"
    )

    class Meta:
        db_table = "contracts"
        verbose_name = "Contrato de Arrendamiento"
        verbose_name_plural = "Contratos de Arrendamiento"
        ordering = ['-start_date', '-contract_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'contract_number'],
                name='unique_contract_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'status', 'end_date']),
            models.Index(fields=['company', 'property_unit', 'status']),
        ]

    def __str__(self):
        return f"Contrato #{self.contract_number} - {self.tenant.business_name} ({self.property_unit.code})"

    @staticmethod
    def calculate_year_end(start_date_val: date) -> date:
        """Retorna siempre el 31 de diciembre del año correspondiente a start_date."""
        return date(start_date_val.year, 12, 31)

    @classmethod
    def generate_monthly_correlative(cls, company: Company, start_date_val: date) -> str:
        """
        Genera el correlativo mensual AAAA/MM/0001 basado en start_date y aislado por empresa.
        Debe invocarse dentro de un bloque transaction.atomic().
        """
        # Bloquea la fila de la empresa para evitar colisiones en peticiones simultáneas
        Company.objects.select_for_update().get(pk=company.pk)

        prefix = f"{start_date_val.year}/{start_date_val.month:02d}/"
        last_contract = (
            cls.objects.filter(company=company, contract_number__startswith=prefix)
            .order_by('-contract_number')
            .first()
        )

        next_seq = 1
        if last_contract and last_contract.contract_number:
            try:
                last_seq = int(last_contract.contract_number.split('/')[-1])
                next_seq = last_seq + 1
            except (ValueError, IndexError):
                next_seq = (
                    cls.objects.filter(company=company, contract_number__startswith=prefix).count() + 1
                )

        return f"{prefix}{next_seq:04d}"


    def calculate_year_end(self) -> date:
        from apps.companies.models import CompanySettings

        settings_obj = CompanySettings.objects.filter(company=self.company).first()
        if settings_obj:
            return settings_obj.calculate_contract_end_date(self.start_date)
        return date(self.start_date.year, 12, 31)


    def clean(self):
        """Validaciones de dominio del contrato."""
        if self.start_date:
            self.end_date = self.calculate_year_end(self.start_date)

        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValidationError("La fecha de inicio no puede ser posterior al 31 de diciembre del mismo año.")

        if self.security_deposit and self.security_deposit > 0 and not self.security_deposit_currency:
            raise ValidationError({
                "security_deposit_currency": "Debe indicar la moneda del depósito de garantía."
            })

        # Evitar solapamiento de contratos ACTIVOS sobre la misma propiedad
        if self.property_unit_id and self.start_date and self.end_date and self.status == ContractStatus.ACTIVE:
            overlapping = Contract.objects.filter(
                company_id=self.company_id,
                property_unit_id=self.property_unit_id,
                status=ContractStatus.ACTIVE,
                start_date__lte=self.end_date,
                end_date__gte=self.start_date,
            )
            if self.pk:
                overlapping = overlapping.exclude(pk=self.pk)

            if overlapping.exists():
                raise ValidationError({
                    "property_unit": "Esta propiedad ya posee un contrato activo que se solapa con el período indicado."
                })

    def save(self, *args, **kwargs):
        if self.start_date:
            self.end_date = self.calculate_year_end(self.start_date)

        if not self.contract_number and self.company_id and self.start_date:
            with transaction.atomic():
                self.contract_number = self.generate_monthly_correlative(self.company, self.start_date)
                super().save(*args, **kwargs)
                return

        super().save(*args, **kwargs)


class ContractFee(CompanyScopedModel):
    """
    Cánones y alícuotas pactadas en el contrato.
    Se inicializan desde los precios vigentes de la propiedad y permiten ajustes
    que actualizan tanto el maestro de precios como PriceHistory.
    """
    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name='fees',
        verbose_name="Contrato"
    )
    concept = models.CharField(
        max_length=30,
        choices=PriceType.choices,
        default=PriceType.RENT,
        verbose_name="Concepto"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='contract_fees',
        verbose_name="Moneda"
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Monto Pactado"
    )
    is_percentage = models.BooleanField(
        default=False,
        verbose_name="¿Es Porcentaje?"
    )

    class Meta:
        db_table = "contract_fees"
        verbose_name = "Tarifa de Contrato"
        verbose_name_plural = "Tarifas de Contratos"
        ordering = ['contract', 'concept']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'contract', 'concept'],
                name='unique_contract_fee_concept_per_company'
            )
        ]

    def __str__(self):
        unit = "%" if self.is_percentage else self.currency.code
        return f"{self.contract.contract_number} - {self.get_concept_display()}: {self.amount} {unit}"