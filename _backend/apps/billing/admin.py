from django.contrib import admin
from apps.billing.models import (
    BillingCharge,
    BillingConfiguration,
    Invoice,
    InvoiceTax,
    PaymentAllocation,
    PaymentMethod,
    PaymentOrder,
    PaymentOrderLine,
    Tax,
    TenantCredit,
)


class CompanyScopedAdminMixin:
    """
    Aísla los registros en el panel administrativo según las membresías activas
    del usuario autenticado, evitando fugas entre empresas.
    """
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(
            company__memberships__user=request.user,
            company__memberships__is_active=True,
        ).distinct()


@admin.register(BillingConfiguration)
class BillingConfigurationAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'company',
        'grace_days',
        'default_late_fee_percentage',
        'auto_apply_late_fees',
        'default_invoice_currency',
        'updated_at',
    )
    list_filter = ('auto_apply_late_fees', 'company')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Tax)
class TaxAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'code',
        'name',
        'rate',
        'applies_to_foreign_currency',
        'is_active',
        'company',
    )
    list_filter = ('is_active', 'applies_to_foreign_currency', 'company')
    search_fields = ('name', 'code', 'description')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(PaymentMethod)
class PaymentMethodAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'name',
        'method_type',
        'currency',
        'requires_reference',
        'is_active',
        'company',
    )
    list_filter = ('method_type', 'currency', 'requires_reference', 'is_active', 'company')
    search_fields = ('name', 'account_details')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(BillingCharge)
class BillingChargeAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'period',
        'tenant',
        'contract',
        'concept',
        'currency',
        'base_amount',
        'late_fee_amount',
        'total_paid_display',
        'pending_amount_display',
        'grace_deadline',
        'status',
        'company',
    )
    list_filter = ('status', 'period', 'concept', 'currency', 'late_fee_applied', 'company')
    search_fields = (
        'period',
        'tenant__business_name',
        'tenant__tax_id',
        'contract__contract_number',
        'contract__property_unit__code',
    )
    raw_id_fields = ('tenant', 'contract')
    readonly_fields = (
        'late_fee_amount',
        'principal_paid',
        'late_fee_paid',
        'late_fee_applied',
        'late_fee_applied_at',
        'created_at',
        'updated_at',
    )
    ordering = ('-period', 'tenant__business_name', 'concept')

    @admin.display(description="Total Abonado")
    def total_paid_display(self, obj):
        return f"{obj.total_paid} {obj.currency.code}"

    @admin.display(description="Saldo Pendiente")
    def pending_amount_display(self, obj):
        return f"{obj.pending_amount} {obj.currency.code}"

    def get_queryset(self, request):
        return super().get_queryset(request).select_related(
            'tenant', 'contract', 'contract__property_unit', 'currency', 'company'
        )


class PaymentOrderLineInline(admin.TabularInline):
    model = PaymentOrderLine
    extra = 0
    fields = (
        'payment_method',
        'currency',
        'amount_received',
        'exchange_rate',
        'equivalent_amount',
        'reference_number',
    )
    readonly_fields = ('equivalent_amount',)


class PaymentAllocationInline(admin.TabularInline):
    model = PaymentAllocation
    extra = 0
    fields = ('charge', 'principal_applied', 'late_fee_applied', 'total_applied')
    readonly_fields = ('charge', 'principal_applied', 'late_fee_applied', 'total_applied')
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(PaymentOrder)
class PaymentOrderAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'order_number',
        'payment_date',
        'tenant',
        'currency',
        'total_amount',
        'allocated_amount',
        'unallocated_amount',
        'target_concept',
        'invoice',
        'status',
        'company',
    )
    list_filter = ('status', 'payment_date', 'currency', 'target_concept', 'company')
    search_fields = (
        'order_number',
        'tenant__business_name',
        'tenant__tax_id',
        'invoice__internal_number',
        'invoice__fiscal_invoice_number',
        'payment_lines__reference_number',
    )
    raw_id_fields = ('tenant', 'invoice')
    readonly_fields = (
        'order_number',
        'total_amount',
        'allocated_amount',
        'unallocated_amount',
        'registered_by',
        'voided_by',
        'voided_at',
        'created_at',
        'updated_at',
    )
    inlines = [PaymentOrderLineInline, PaymentAllocationInline]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related(
            'tenant', 'currency', 'invoice', 'registered_by', 'company'
        )


class InvoiceTaxInline(admin.TabularInline):
    model = InvoiceTax
    extra = 0
    fields = ('tax', 'taxable_base', 'rate_snapshot', 'tax_amount')
    readonly_fields = ('tax', 'taxable_base', 'rate_snapshot', 'tax_amount')
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Invoice)
class InvoiceAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'internal_number',
        'fiscal_invoice_number',
        'fiscal_control_number',
        'issue_date',
        'tenant',
        'currency',
        'subtotal_amount',
        'tax_amount',
        'total_amount',
        'status',
        'company',
    )
    list_filter = ('status', 'issue_date', 'currency', 'company')
    search_fields = (
        'internal_number',
        'fiscal_invoice_number',
        'fiscal_control_number',
        'tenant__business_name',
        'tenant__tax_id',
    )
    raw_id_fields = ('tenant',)
    readonly_fields = (
        'internal_number',
        'subtotal_amount',
        'tax_amount',
        'total_amount',
        'created_by',
        'voided_by',
        'voided_at',
        'created_at',
        'updated_at',
    )
    inlines = [InvoiceTaxInline]

    fieldsets = (
        ('Identificación y Correlativos', {
            'fields': (
                'company',
                'internal_number',
                'fiscal_invoice_number',
                'fiscal_control_number',
                'issue_date',
                'status',
            )
        }),
        ('Cliente y Totales', {
            'fields': (
                'tenant',
                'currency',
                'subtotal_amount',
                'tax_amount',
                'total_amount',
                'notes',
            )
        }),
        ('Auditoría y Anulación', {
            'fields': (
                'created_by',
                'voided_by',
                'voided_at',
                'void_reason',
                'created_at',
                'updated_at',
            )
        }),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).select_related(
            'tenant', 'currency', 'created_by', 'company'
        )


@admin.register(TenantCredit)
class TenantCreditAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'tenant',
        'currency',
        'available_amount',
        'source_payment_order',
        'created_at',
        'company',
    )
    list_filter = ('currency', 'company')
    search_fields = ('tenant__business_name', 'source_payment_order__order_number')
    raw_id_fields = ('tenant', 'source_payment_order')
    readonly_fields = ('created_at', 'updated_at')