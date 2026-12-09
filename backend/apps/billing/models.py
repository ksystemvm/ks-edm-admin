from datetime import date, timedelta
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models, transaction

from config.models import CompanyScopedModel
from apps.companies.models import Company, Currency
from apps.register.models import Tenant
from apps.building.models import PriceType
from apps.contracts.models import Contract


PERIOD_VALIDATOR = RegexValidator(
    regex=r'^\d{4}-(0[1-9]|1[0-2])$',
    message="El período debe tener el formato AAAA-MM (ej. 2026-11)."
)


class ChargeStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pendiente'
    PARTIAL = 'PARTIAL', 'Abonado Parcialmente'
    PAID = 'PAID', 'Pagado'
    OVERDUE = 'OVERDUE', 'Vencido / En Mora'
    WAIVED = 'WAIVED', 'Exonerado'
    CANCELLED = 'CANCELLED', 'Anulado'


class PaymentMethodType(models.TextChoices):
    CASH = 'CASH', 'Efectivo'
    CARD = 'CARD', 'Tarjeta (Débito / Crédito)'
    TRANSFER = 'TRANSFER', 'Transferencia Bancaria'
    PAGO_MOVIL = 'PAGO_MOVIL', 'Pago Móvil'
    ZELLE = 'ZELLE', 'Zelle / Billetera Digital'
    CHECK = 'CHECK', 'Cheque'
    OTHER = 'OTHER', 'Otro'


class PaymentOrderStatus(models.TextChoices):
    CONFIRMED = 'CONFIRMED', 'Confirmada'
    VOIDED = 'VOIDED', 'Anulada'


class InvoiceStatus(models.TextChoices):
    ISSUED = 'ISSUED', 'Emitida'
    VOIDED = 'VOIDED', 'Anulada'


class BillingConfiguration(CompanyScopedModel):
    """
    Parámetros globales de cobranza por empresa.
    Preparado para integrarse al panel de configuración general.
    """
    grace_days = models.PositiveIntegerField(
        default=6,
        verbose_name="Días de Gracia antes de Mora",
        help_text="Cantidad de días posteriores a la emisión antes de aplicar mora (por defecto: 6 días)."
    )
    default_late_fee_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Porcentaje de Mora por Defecto (%)",
        help_text="Se usa si el contrato no tiene definido un porcentaje de mora propio."
    )
    auto_apply_late_fees = models.BooleanField(
        default=True,
        verbose_name="¿Aplicar mora automáticamente al vencer días de gracia?"
    )
    default_invoice_currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='billing_configs',
        verbose_name="Moneda Principal de Facturación"
    )

    class Meta:
        db_table = "billing_configurations"
        verbose_name = "Configuración de Cobranza"
        verbose_name_plural = "Configuraciones de Cobranza"
        constraints = [
            models.UniqueConstraint(
                fields=['company'],
                name='unique_billing_config_per_company'
            )
        ]

    def __str__(self):
        return f"Configuración Cobranza - {self.company.name} (Gracia: {self.grace_days} días)"


class Tax(CompanyScopedModel):
    """
    Catálogo de impuestos aplicables al emitir facturas (ej. IVA 16%, IGTF 3%, Exento 0%).
    """
    name = models.CharField(max_length=100, verbose_name="Nombre del Impuesto")
    code = models.CharField(max_length=20, verbose_name="Código", help_text="Ej. IVA, IGTF, EXENTO")
    rate = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        verbose_name="Alícuota / Porcentaje (%)"
    )
    applies_to_foreign_currency = models.BooleanField(
        default=False,
        verbose_name="¿Aplica solo a pagos en divisa / moneda cambiaria?",
        help_text="Útil para impuestos como el IGTF sobre pagos en moneda extranjera."
    )
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name="Descripción")

    class Meta:
        db_table = "billing_taxes"
        verbose_name = "Impuesto"
        verbose_name_plural = "Impuestos"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'code'],
                name='unique_tax_code_per_company'
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.rate}%)"


class PaymentMethod(CompanyScopedModel):
    """
    Formas de pago habilitadas por empresa (Efectivo, Transferencia, Pago Móvil, Tarjeta, etc.)
    en moneda principal o moneda cambiaria.
    """
    name = models.CharField(
        max_length=100,
        verbose_name="Nombre de la Forma de Pago",
        help_text="Ej. Efectivo USD, Pago Móvil Banesco, Transferencia Nacional, Zelle"
    )
    method_type = models.CharField(
        max_length=20,
        choices=PaymentMethodType.choices,
        default=PaymentMethodType.TRANSFER,
        verbose_name="Tipo de Instrumento"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='payment_methods',
        verbose_name="Moneda Asociada",
        help_text="Opcional: restringe esta forma de pago a una moneda específica (base o cambiaria)."
    )
    requires_reference = models.BooleanField(
        default=True,
        verbose_name="¿Requiere número de referencia?"
    )
    account_details = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name="Datos de Cuenta / Receptor"
    )

    class Meta:
        db_table = "billing_payment_methods"
        verbose_name = "Forma de Pago"
        verbose_name_plural = "Formas de Pago"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'name'],
                name='unique_payment_method_name_per_company'
            )
        ]

    def __str__(self):
        curr = f" ({self.currency.code})" if self.currency else ""
        return f"{self.name}{curr}"


class BillingCharge(CompanyScopedModel):
    """
    Cargo mensual generado por responsabilidad de pago (concepto) para cada inquilino activo.
    Período en formato 'AAAA-MM' (ej. '2026-11').
    """
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.PROTECT,
        related_name='billing_charges',
        verbose_name="Inquilino"
    )
    contract = models.ForeignKey(
        Contract,
        on_delete=models.PROTECT,
        related_name='billing_charges',
        verbose_name="Contrato"
    )
    period = models.CharField(
        max_length=7,
        validators=[PERIOD_VALIDATOR],
        verbose_name="Período (AAAA-MM)",
        help_text="Formato AAAA-MM, por ejemplo: 2026-11"
    )
    concept = models.CharField(
        max_length=30,
        choices=PriceType.choices,
        verbose_name="Responsabilidad de Pago / Concepto"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='billing_charges',
        verbose_name="Moneda del Cargo"
    )

    # Montos del cargo
    base_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Monto Base del Cargo"
    )
    late_fee_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Interés de Mora Acumulado"
    )
    principal_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Capital Abonado"
    )
    late_fee_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Mora Abonada"
    )

    # Control de vencimiento y mora
    issue_date = models.DateField(verbose_name="Fecha de Emisión")
    grace_deadline = models.DateField(
        verbose_name="Fecha Límite sin Mora",
        help_text="Fecha de emisión + días de gracia configurados (ej. +6 días)."
    )
    late_fee_applied = models.BooleanField(
        default=False,
        verbose_name="¿Mora Aplicada?"
    )
    late_fee_applied_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Fecha de Aplicación de Mora"
    )

    status = models.CharField(
        max_length=20,
        choices=ChargeStatus.choices,
        default=ChargeStatus.PENDING,
        verbose_name="Estado del Cargo"
    )
    notes = models.CharField(max_length=255, blank=True, null=True, verbose_name="Observaciones")

    class Meta:
        db_table = "billing_charges"
        verbose_name = "Cargo Mensual"
        verbose_name_plural = "Cargos Mensuales"
        # Orden cronológico estricto del período más antiguo al más reciente
        ordering = ['period', 'issue_date', 'concept']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'contract', 'period', 'concept'],
                name='unique_contract_period_concept_charge'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'tenant', 'status', 'period']),
            models.Index(fields=['company', 'period', 'concept']),
            models.Index(fields=['company', 'status', 'grace_deadline']),
        ]

    @property
    def total_amount(self) -> Decimal:
        return self.base_amount + self.late_fee_amount

    @property
    def total_paid(self) -> Decimal:
        return self.principal_paid + self.late_fee_paid

    @property
    def pending_principal(self) -> Decimal:
        return max(Decimal('0.00'), self.base_amount - self.principal_paid)

    @property
    def pending_late_fee(self) -> Decimal:
        return max(Decimal('0.00'), self.late_fee_amount - self.late_fee_paid)

    @property
    def pending_amount(self) -> Decimal:
        return max(Decimal('0.00'), self.total_amount - self.total_paid)

    def refresh_status(self, save=True):
        """Recalcula el estado del cargo según sus abonos y vencimiento."""
        if self.status in [ChargeStatus.WAIVED, ChargeStatus.CANCELLED]:
            return
        if self.pending_amount <= Decimal('0.00'):
            self.status = ChargeStatus.PAID
        elif self.total_paid > Decimal('0.00'):
            self.status = ChargeStatus.PARTIAL
        elif self.late_fee_applied:
            self.status = ChargeStatus.OVERDUE
        else:
            self.status = ChargeStatus.PENDING

        if save:
            self.save(update_fields=['status', 'updated_at'])

    def __str__(self):
        return (
            f"[{self.period}] {self.tenant.business_name} - "
            f"{self.get_concept_display()}: Pendiente {self.pending_amount} {self.currency.code}"
        )


class Invoice(CompanyScopedModel):
    """
    Factura con impuestos generada únicamente cuando el cliente la solicita,
    asociada a una o varias Órdenes de Pago.
    """
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.PROTECT,
        related_name='invoices',
        verbose_name="Inquilino / Cliente"
    )
    internal_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Correlativo Interno",
        help_text="Generado automáticamente con formato INV-AAAA/MM/0001."
    )
    fiscal_invoice_number = models.CharField(
        max_length=50,
        blank=True,
        verbose_name="Número de Factura Fiscal",
        help_text="Editable. Si se omite, asume el correlativo interno."
    )
    fiscal_control_number = models.CharField(
        max_length=50,
        blank=True,
        verbose_name="Número de Control Fiscal",
        help_text="Editable. Si se omite, asume el correlativo interno."
    )
    issue_date = models.DateField(default=date.today, verbose_name="Fecha de Emisión")
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='invoices',
        verbose_name="Moneda de Facturación"
    )

    subtotal_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Base Imponible / Subtotal (Sin Impuesto)"
    )
    tax_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Total Impuestos"
    )
    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Total Facturado (Con Impuestos)"
    )

    status = models.CharField(
        max_length=20,
        choices=InvoiceStatus.choices,
        default=InvoiceStatus.ISSUED,
        verbose_name="Estado de Factura"
    )
    notes = models.TextField(blank=True, null=True, verbose_name="Observaciones")

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoices_created',
        verbose_name="Emitida por"
    )
    voided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoices_voided',
        verbose_name="Anulada por"
    )
    voided_at = models.DateTimeField(null=True, blank=True, verbose_name="Fecha de Anulación")
    void_reason = models.TextField(blank=True, null=True, verbose_name="Motivo de Anulación")

    class Meta:
        db_table = "billing_invoices"
        verbose_name = "Factura"
        verbose_name_plural = "Facturas"
        ordering = ['-issue_date', '-internal_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'internal_number'],
                name='unique_invoice_internal_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'tenant', 'status']),
            models.Index(fields=['company', 'fiscal_invoice_number']),
        ]

    @classmethod
    def generate_internal_correlative(cls, company: Company, issue_date_val: date) -> str:
        """
        Genera el correlativo visible INV-AAAA/MM/0001 aislado por empresa.
        Debe llamarse dentro de transaction.atomic().
        """
        Company.objects.select_for_update().get(pk=company.pk)
        prefix = f"INV-{issue_date_val.year}/{issue_date_val.month:02d}/"
        last_inv = (
            cls.objects.filter(company=company, internal_number__startswith=prefix)
            .order_by('-internal_number')
            .first()
        )
        next_seq = 1
        if last_inv and last_inv.internal_number:
            try:
                next_seq = int(last_inv.internal_number.split('/')[-1]) + 1
            except (ValueError, IndexError):
                next_seq = cls.objects.filter(
                    company=company, internal_number__startswith=prefix
                ).count() + 1

        return f"{prefix}{next_seq:04d}"

    def save(self, *args, **kwargs):
        if not self.internal_number and self.company_id:
            with transaction.atomic():
                self.internal_number = self.generate_internal_correlative(
                    self.company, self.issue_date or date.today()
                )
                if not self.fiscal_invoice_number:
                    self.fiscal_invoice_number = self.internal_number
                if not self.fiscal_control_number:
                    self.fiscal_control_number = self.internal_number
                super().save(*args, **kwargs)
                return

        # Si se limpia alguno en edición, respaldar con el correlativo interno
        if self.internal_number:
            if not self.fiscal_invoice_number:
                self.fiscal_invoice_number = self.internal_number
            if not self.fiscal_control_number:
                self.fiscal_control_number = self.internal_number

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.internal_number} (Fiscal: {self.fiscal_invoice_number}) - {self.tenant.business_name}"


class InvoiceTax(CompanyScopedModel):
    """
    Desglose de impuestos aplicados en una factura.
    """
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name='tax_lines',
        verbose_name="Factura"
    )
    tax = models.ForeignKey(
        Tax,
        on_delete=models.PROTECT,
        related_name='invoice_usages',
        verbose_name="Impuesto"
    )
    taxable_base = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Base Imponible"
    )
    rate_snapshot = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        verbose_name="Alícuota Aplicada (%)"
    )
    tax_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto del Impuesto"
    )

    class Meta:
        db_table = "billing_invoice_taxes"
        verbose_name = "Impuesto de Factura"
        verbose_name_plural = "Impuestos de Facturas"
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'invoice', 'tax'],
                name='unique_tax_per_invoice'
            )
        ]

    def __str__(self):
        return f"{self.invoice.internal_number} - {self.tax.code}: {self.tax_amount}"


class PaymentOrder(CompanyScopedModel):
    """
    Orden de Pago registrada al recibir un abono o pago total de un inquilino.
    Se registra SIN impuesto; puede asociarse posteriormente o al instante a una Factura.
    """
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.PROTECT,
        related_name='payment_orders',
        verbose_name="Inquilino"
    )
    order_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Número de Orden de Pago",
        help_text="Correlativo automático: OP-AAAA/MM/0001"
    )
    payment_date = models.DateField(default=date.today, verbose_name="Fecha de Pago")

    # Moneda de consolidación del pago
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='payment_orders',
        verbose_name="Moneda Principal de la Orden"
    )
    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Total Recibido (Sin Impuesto)"
    )
    allocated_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Monto Aplicado a Deudas"
    )
    unallocated_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Excedente / Saldo a Favor"
    )

    # Permite dirigir un pago parcial a una responsabilidad específica (ej. solo Canon Base)
    target_concept = models.CharField(
        max_length=30,
        choices=PriceType.choices,
        null=True,
        blank=True,
        verbose_name="Responsabilidad Dirigida (Opcional)",
        help_text="Si se indica, el pago se abona solo a ese concepto (del período más antiguo al más reciente)."
    )

    # Asociación opcional a Factura (varias órdenes pueden agruparse en una misma factura)
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payment_orders',
        verbose_name="Factura Asociada"
    )

    status = models.CharField(
        max_length=20,
        choices=PaymentOrderStatus.choices,
        default=PaymentOrderStatus.CONFIRMED,
        verbose_name="Estado"
    )
    notes = models.TextField(blank=True, null=True, verbose_name="Observaciones / Concepto")

    registered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payment_orders_registered',
        verbose_name="Registrado por"
    )
    voided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payment_orders_voided',
        verbose_name="Anulado por"
    )
    voided_at = models.DateTimeField(null=True, blank=True, verbose_name="Fecha de Anulación")
    void_reason = models.TextField(blank=True, null=True, verbose_name="Motivo de Anulación")

    class Meta:
        db_table = "billing_payment_orders"
        verbose_name = "Orden de Pago"
        verbose_name_plural = "Órdenes de Pago"
        ordering = ['-payment_date', '-order_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'order_number'],
                name='unique_payment_order_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'tenant', 'status']),
            models.Index(fields=['company', 'payment_date']),
        ]

    @classmethod
    def generate_correlative(cls, company: Company, payment_date_val: date) -> str:
        Company.objects.select_for_update().get(pk=company.pk)
        prefix = f"OP-{payment_date_val.year}/{payment_date_val.month:02d}/"
        last_op = (
            cls.objects.filter(company=company, order_number__startswith=prefix)
            .order_by('-order_number')
            .first()
        )
        next_seq = 1
        if last_op and last_op.order_number:
            try:
                next_seq = int(last_op.order_number.split('/')[-1]) + 1
            except (ValueError, IndexError):
                next_seq = cls.objects.filter(
                    company=company, order_number__startswith=prefix
                ).count() + 1

        return f"{prefix}{next_seq:04d}"

    def save(self, *args, **kwargs):
        if not self.order_number and self.company_id:
            with transaction.atomic():
                self.order_number = self.generate_correlative(
                    self.company, self.payment_date or date.today()
                )
                super().save(*args, **kwargs)
                return
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.order_number} - {self.tenant.business_name} ({self.total_amount} {self.currency.code})"


class PaymentOrderLine(CompanyScopedModel):
    """
    Desglose de instrumentos de pago dentro de una Orden de Pago.
    Soporta pagos mixtos en moneda principal y moneda cambiaria (Efectivo, Pago Móvil, Transferencia, etc.).
    """
    payment_order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.CASCADE,
        related_name='payment_lines',
        verbose_name="Orden de Pago"
    )
    payment_method = models.ForeignKey(
        PaymentMethod,
        on_delete=models.PROTECT,
        related_name='payment_lines',
        verbose_name="Forma de Pago"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='payment_lines',
        verbose_name="Moneda Recibida"
    )
    amount_received = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Recibido en esta Moneda"
    )
    exchange_rate = models.DecimalField(
        max_digits=16,
        decimal_places=6,
        default=Decimal('1.000000'),
        verbose_name="Tasa de Cambio Aplicada",
        help_text="Factor para convertir amount_received a la moneda de la Orden de Pago (1.0 si es la misma)."
    )
    equivalent_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Equivalente (Moneda de Orden)"
    )
    reference_number = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name="Número de Referencia / Comprobante"
    )

    class Meta:
        db_table = "billing_payment_order_lines"
        verbose_name = "Detalle de Forma de Pago"
        verbose_name_plural = "Detalles de Formas de Pago"

    def __str__(self):
        return f"{self.payment_method.name}: {self.amount_received} {self.currency.code}"


class PaymentAllocation(CompanyScopedModel):
    """
    Trazabilidad exacta de cómo una Orden de Pago amortizó cada cargo mensual,
    respetando el orden cronológico (períodos más antiguos a más recientes).
    """
    payment_order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.CASCADE,
        related_name='allocations',
        verbose_name="Orden de Pago"
    )
    charge = models.ForeignKey(
        BillingCharge,
        on_delete=models.PROTECT,
        related_name='allocations',
        verbose_name="Cargo Mensual Amortizado"
    )
    principal_applied = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Abono a Capital"
    )
    late_fee_applied = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Abono a Mora"
    )
    total_applied = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Total Aplicado al Cargo"
    )

    class Meta:
        db_table = "billing_payment_allocations"
        verbose_name = "Aplicación de Pago"
        verbose_name_plural = "Aplicaciones de Pagos"
        ordering = ['charge__period', 'charge__concept']

    def __str__(self):
        return (
            f"{self.payment_order.order_number} -> [{self.charge.period}] "
            f"{self.charge.get_concept_display()}: {self.total_applied}"
        )


class TenantCredit(CompanyScopedModel):
    """
    Saldo a favor disponible del inquilino cuando realiza un abono mayor a su deuda actual.
    """
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.PROTECT,
        related_name='credit_balances',
        verbose_name="Inquilino"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='tenant_credits',
        verbose_name="Moneda"
    )
    source_payment_order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.PROTECT,
        related_name='generated_credits',
        verbose_name="Orden de Pago Origen"
    )
    available_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Saldo a Favor Disponible"
    )

    class Meta:
        db_table = "billing_tenant_credits"
        verbose_name = "Saldo a Favor de Inquilino"
        verbose_name_plural = "Saldos a Favor de Inquilinos"

    def __str__(self):
        return f"Crédito {self.tenant.business_name}: {self.available_amount} {self.currency.code}"