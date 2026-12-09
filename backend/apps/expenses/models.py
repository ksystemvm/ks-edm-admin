from datetime import date
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models, transaction

from config.models import CompanyScopedModel
from apps.companies.models import Company, Currency
from apps.register.models import Person, Provider
from apps.building.models import Building, Property
from apps.billing.models import PaymentMethod, PERIOD_VALIDATOR


class MaintenancePriority(models.TextChoices):
    LOW = 'LOW', 'Baja'
    MEDIUM = 'MEDIUM', 'Media'
    HIGH = 'HIGH', 'Alta'
    URGENT = 'URGENT', 'Urgente'


class MaintenanceStatus(models.TextChoices):
    OPEN = 'OPEN', 'Abierta / Pendiente'
    IN_PROGRESS = 'IN_PROGRESS', 'En Ejecución'
    COMPLETED = 'COMPLETED', 'Completada'
    CANCELLED = 'CANCELLED', 'Cancelada'


class ExpenseDocumentType(models.TextChoices):
    INVOICE = 'INVOICE', 'Factura Fiscal'
    DELIVERY_NOTE = 'DELIVERY_NOTE', 'Nota de Entrega'
    RECEIPT = 'RECEIPT', 'Recibo / Honorarios'
    UTILITY_BILL = 'UTILITY_BILL', 'Recibo de Servicio Público'
    PETTY_CASH = 'PETTY_CASH', 'Vale de Caja Chica'
    OTHER = 'OTHER', 'Otro Documento'


class ExpenseStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pendiente por Pagar'
    PARTIAL = 'PARTIAL', 'Abonado Parcialmente'
    PAID = 'PAID', 'Pagado'
    OVERDUE = 'OVERDUE', 'Vencido'
    VOIDED = 'VOIDED', 'Anulado'


class ExpensePaymentStatus(models.TextChoices):
    CONFIRMED = 'CONFIRMED', 'Confirmado'
    VOIDED = 'VOIDED', 'Anulado'


def generate_monthly_sequence(model_cls, company: Company, field_name: str, prefix_code: str, ref_date: date) -> str:
    """
    Genera correlativos aislados por empresa con formato PREFIJO-AAAA/MM/0001.
    Debe ejecutarse dentro de transaction.atomic().
    """
    Company.objects.select_for_update().get(pk=company.pk)
    prefix = f"{prefix_code}-{ref_date.year}/{ref_date.month:02d}/"
    last_obj = (
        model_cls.objects.filter(company=company, **{f"{field_name}__startswith": prefix})
        .order_by(f"-{field_name}")
        .first()
    )
    next_seq = 1
    if last_obj:
        last_val = getattr(last_obj, field_name, "")
        try:
            next_seq = int(last_val.split('/')[-1]) + 1
        except (ValueError, IndexError):
            next_seq = model_cls.objects.filter(
                company=company, **{f"{field_name}__startswith": prefix}
            ).count() + 1

    return f"{prefix}{next_seq:04d}"


class ExpenseCategory(CompanyScopedModel):
    """
    Categorías contables y operativas de gastos por empresa.
    """
    name = models.CharField(max_length=100, verbose_name="Nombre de la Categoría")
    code = models.CharField(max_length=20, blank=True, null=True, verbose_name="Código Contable")
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name="Descripción")

    class Meta:
        db_table = "expense_categories"
        verbose_name = "Categoría de Gasto"
        verbose_name_plural = "Categorías de Gastos"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'name'],
                name='unique_expense_category_name_per_company'
            )
        ]

    def __str__(self):
        return f"{self.code} - {self.name}" if self.code else self.name


class MaintenanceOrder(CompanyScopedModel):
    """
    Orden de trabajo para mantenimiento preventivo o correctivo en edificios o locales.
    """
    order_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Número de Orden",
        help_text="Correlativo automático: OM-AAAA/MM/0001"
    )
    building = models.ForeignKey(
        Building,
        on_delete=models.PROTECT,
        related_name='maintenance_orders',
        verbose_name="Edificio / Complejo"
    )
    property_unit = models.ForeignKey(
        Property,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='maintenance_orders',
        verbose_name="Propiedad / Local (Opcional)",
        help_text="Dejar vacío si el mantenimiento corresponde a áreas comunes del edificio."
    )
    provider = models.ForeignKey(
        Provider,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='maintenance_orders',
        verbose_name="Proveedor Contratista"
    )
    assigned_worker = models.ForeignKey(
        Person,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_maintenance_orders',
        verbose_name="Trabajador / Responsable Interno"
    )

    title = models.CharField(max_length=150, verbose_name="Título / Resumen del Trabajo")
    description = models.TextField(verbose_name="Descripción Detallada")
    priority = models.CharField(
        max_length=15,
        choices=MaintenancePriority.choices,
        default=MaintenancePriority.MEDIUM,
        verbose_name="Prioridad"
    )
    status = models.CharField(
        max_length=20,
        choices=MaintenanceStatus.choices,
        default=MaintenanceStatus.OPEN,
        verbose_name="Estado"
    )

    scheduled_date = models.DateField(default=date.today, verbose_name="Fecha Programada")
    completed_date = models.DateField(null=True, blank=True, verbose_name="Fecha de Culminación")

    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='maintenance_orders',
        verbose_name="Moneda del Presupuesto"
    )
    estimated_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Costo Estimado / Presupuestado"
    )
    completion_notes = models.TextField(blank=True, null=True, verbose_name="Informe de Cierre")

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='maintenance_orders_created',
        verbose_name="Creado por"
    )

    class Meta:
        db_table = "expense_maintenance_orders"
        verbose_name = "Orden de Mantenimiento"
        verbose_name_plural = "Órdenes de Mantenimiento"
        ordering = ['-scheduled_date', '-order_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'order_number'],
                name='unique_maintenance_order_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'status', 'priority']),
            models.Index(fields=['company', 'building', 'status']),
        ]

    def clean(self):
        if self.property_unit_id and self.building_id:
            if self.property_unit.floor.building_id != self.building_id:
                raise ValidationError({
                    "property_unit": "La propiedad seleccionada no pertenece al edificio indicado."
                })

    def save(self, *args, **kwargs):
        if not self.order_number and self.company_id:
            with transaction.atomic():
                self.order_number = generate_monthly_sequence(
                    MaintenanceOrder, self.company, 'order_number', 'OM', self.scheduled_date or date.today()
                )
                super().save(*args, **kwargs)
                return
        super().save(*args, **kwargs)

    def __str__(self):
        target = self.property_unit.code if self.property_unit else self.building.code
        return f"{self.order_number} - {self.title} ({target})"


class Expense(CompanyScopedModel):
    """
    Registro de Gasto / Cuenta por Pagar (factura de proveedor, servicio público o caja chica).
    """
    expense_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Correlativo Interno",
        help_text="Correlativo automático: EXP-AAAA/MM/0001"
    )
    period = models.CharField(
        max_length=7,
        validators=[PERIOD_VALIDATOR],
        verbose_name="Período Contable (AAAA-MM)",
        help_text="Formato AAAA-MM, por ejemplo: 2026-11"
    )
    category = models.ForeignKey(
        ExpenseCategory,
        on_delete=models.PROTECT,
        related_name='expenses',
        verbose_name="Categoría de Gasto"
    )
    provider = models.ForeignKey(
        Provider,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='expenses',
        verbose_name="Proveedor (Opcional para Caja Chica)"
    )
    building = models.ForeignKey(
        Building,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='expenses',
        verbose_name="Edificio Imputado (Opcional)",
        help_text="Dejar vacío si es un gasto administrativo general de la empresa."
    )
    property_unit = models.ForeignKey(
        Property,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='expenses',
        verbose_name="Propiedad / Local Imputado (Opcional)"
    )
    maintenance_order = models.ForeignKey(
        MaintenanceOrder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expenses',
        verbose_name="Orden de Mantenimiento Asociada"
    )

    # Datos del comprobante del proveedor
    document_type = models.CharField(
        max_length=20,
        choices=ExpenseDocumentType.choices,
        default=ExpenseDocumentType.INVOICE,
        verbose_name="Tipo de Comprobante"
    )
    supplier_invoice_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        verbose_name="N° Factura / Recibo del Proveedor"
    )
    supplier_control_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        verbose_name="N° Control Fiscal del Proveedor"
    )
    issue_date = models.DateField(default=date.today, verbose_name="Fecha de Emisión")
    due_date = models.DateField(null=True, blank=True, verbose_name="Fecha de Vencimiento")

    # Montos y moneda
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='expenses',
        verbose_name="Moneda del Gasto"
    )
    subtotal_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Base Imponible / Subtotal"
    )
    tax_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Monto de Impuestos (IVA / Otros)"
    )
    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Total del Gasto"
    )
    paid_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Monto Pagado / Abonado"
    )

    status = models.CharField(
        max_length=20,
        choices=ExpenseStatus.choices,
        default=ExpenseStatus.PENDING,
        verbose_name="Estado de Pago"
    )
    description = models.CharField(max_length=255, verbose_name="Concepto / Descripción del Gasto")
    notes = models.TextField(blank=True, null=True, verbose_name="Observaciones")

    # Auditoría
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expenses_created',
        verbose_name="Registrado por"
    )
    voided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expenses_voided',
        verbose_name="Anulado por"
    )
    voided_at = models.DateTimeField(null=True, blank=True, verbose_name="Fecha de Anulación")
    void_reason = models.TextField(blank=True, null=True, verbose_name="Motivo de Anulación")

    class Meta:
        db_table = "expenses"
        verbose_name = "Gasto / Cuenta por Pagar"
        verbose_name_plural = "Gastos y Cuentas por Pagar"
        ordering = ['-issue_date', '-expense_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'expense_number'],
                name='unique_expense_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'period', 'status']),
            models.Index(fields=['company', 'provider', 'status']),
            models.Index(fields=['company', 'building', 'period']),
        ]

    @property
    def pending_amount(self) -> Decimal:
        if self.status == ExpenseStatus.VOIDED:
            return Decimal('0.00')
        return max(Decimal('0.00'), self.total_amount - self.paid_amount)

    def refresh_status(self, save=True):
        if self.status == ExpenseStatus.VOIDED:
            return
        if self.pending_amount <= Decimal('0.00'):
            self.status = ExpenseStatus.PAID
        elif self.paid_amount > Decimal('0.00'):
            self.status = ExpenseStatus.PARTIAL
        elif self.due_date and self.due_date < date.today():
            self.status = ExpenseStatus.OVERDUE
        else:
            self.status = ExpenseStatus.PENDING

        if save:
            self.save(update_fields=['status', 'updated_at'])

    def clean(self):
        if self.property_unit_id and self.building_id:
            if self.property_unit.floor.building_id != self.building_id:
                raise ValidationError({
                    "property_unit": "La propiedad seleccionada no pertenece al edificio indicado."
                })

    def save(self, *args, **kwargs):
        self.total_amount = (self.subtotal_amount or Decimal('0.00')) + (self.tax_amount or Decimal('0.00'))
        if not self.period and self.issue_date:
            self.period = self.issue_date.strftime('%Y-%m')

        if not self.expense_number and self.company_id:
            with transaction.atomic():
                self.expense_number = generate_monthly_sequence(
                    Expense, self.company, 'expense_number', 'EXP', self.issue_date or date.today()
                )
                super().save(*args, **kwargs)
                return

        super().save(*args, **kwargs)

    def __str__(self):
        prov = self.provider.name if self.provider else "Gasto Directo"
        return f"{self.expense_number} [{self.period}] - {prov}: {self.total_amount} {self.currency.code}"


class ExpensePayment(CompanyScopedModel):
    """
    Comprobante de Egreso / Orden de Pago emitida a un proveedor o gasto directo.
    """
    payment_number = models.CharField(
        max_length=30,
        blank=True,
        verbose_name="Número de Comprobante de Egreso",
        help_text="Correlativo automático: CE-AAAA/MM/0001"
    )
    provider = models.ForeignKey(
        Provider,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='expense_payments',
        verbose_name="Proveedor Beneficiario"
    )
    payment_date = models.DateField(default=date.today, verbose_name="Fecha de Pago")
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='expense_payments',
        verbose_name="Moneda Principal del Egreso"
    )
    total_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Total Desembolsado"
    )
    allocated_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name="Monto Aplicado a Gastos"
    )
    status = models.CharField(
        max_length=20,
        choices=ExpensePaymentStatus.choices,
        default=ExpensePaymentStatus.CONFIRMED,
        verbose_name="Estado"
    )
    notes = models.TextField(blank=True, null=True, verbose_name="Observaciones / Concepto de Pago")

    registered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expense_payments_registered',
        verbose_name="Registrado por"
    )
    voided_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='expense_payments_voided',
        verbose_name="Anulado por"
    )
    voided_at = models.DateTimeField(null=True, blank=True, verbose_name="Fecha de Anulación")
    void_reason = models.TextField(blank=True, null=True, verbose_name="Motivo de Anulación")

    class Meta:
        db_table = "expense_payments"
        verbose_name = "Comprobante de Egreso"
        verbose_name_plural = "Comprobantes de Egreso"
        ordering = ['-payment_date', '-payment_number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'payment_number'],
                name='unique_expense_payment_number_per_company'
            )
        ]
        indexes = [
            models.Index(fields=['company', 'provider', 'status']),
            models.Index(fields=['company', 'payment_date']),
        ]

    def save(self, *args, **kwargs):
        if not self.payment_number and self.company_id:
            with transaction.atomic():
                self.payment_number = generate_monthly_sequence(
                    ExpensePayment, self.company, 'payment_number', 'CE', self.payment_date or date.today()
                )
                super().save(*args, **kwargs)
                return
        super().save(*args, **kwargs)

    def __str__(self):
        beneficiary = self.provider.name if self.provider else "Beneficiario Directo"
        return f"{self.payment_number} - {beneficiary} ({self.total_amount} {self.currency.code})"


class ExpensePaymentLine(CompanyScopedModel):
    """
    Desglose de formas de pago utilizadas en un Comprobante de Egreso
    (soporta pagos mixtos en moneda principal y moneda cambiaria).
    """
    expense_payment = models.ForeignKey(
        ExpensePayment,
        on_delete=models.CASCADE,
        related_name='payment_lines',
        verbose_name="Comprobante de Egreso"
    )
    payment_method = models.ForeignKey(
        PaymentMethod,
        on_delete=models.PROTECT,
        related_name='expense_payment_lines',
        verbose_name="Forma de Pago"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name='expense_payment_lines',
        verbose_name="Moneda Pagada"
    )
    amount_paid = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Pagado en esta Moneda"
    )
    exchange_rate = models.DecimalField(
        max_digits=16,
        decimal_places=6,
        default=Decimal('1.000000'),
        verbose_name="Tasa de Cambio Aplicada"
    )
    equivalent_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Equivalente (Moneda del Egreso)"
    )
    reference_number = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name="Número de Referencia / Transferencia"
    )

    class Meta:
        db_table = "expense_payment_lines"
        verbose_name = "Detalle de Forma de Egreso"
        verbose_name_plural = "Detalles de Formas de Egreso"

    def __str__(self):
        return f"{self.payment_method.name}: {self.amount_paid} {self.currency.code}"


class ExpensePaymentAllocation(CompanyScopedModel):
    """
    Trazabilidad de cuánto dinero de un Comprobante de Egreso amortizó cada Gasto.
    """
    expense_payment = models.ForeignKey(
        ExpensePayment,
        on_delete=models.CASCADE,
        related_name='allocations',
        verbose_name="Comprobante de Egreso"
    )
    expense = models.ForeignKey(
        Expense,
        on_delete=models.PROTECT,
        related_name='allocations',
        verbose_name="Gasto Amortizado"
    )
    amount_applied = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        verbose_name="Monto Aplicado al Gasto"
    )

    class Meta:
        db_table = "expense_payment_allocations"
        verbose_name = "Aplicación de Egreso"
        verbose_name_plural = "Aplicaciones de Egresos"
        ordering = ['expense__issue_date', 'expense__expense_number']

    def __str__(self):
        return f"{self.expense_payment.payment_number} -> {self.expense.expense_number}: {self.amount_applied}"