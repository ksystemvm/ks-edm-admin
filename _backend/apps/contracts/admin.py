from django.contrib import admin
from apps.contracts.models import Contract, ContractFee


class ContractFeeInline(admin.TabularInline):
    model = ContractFee
    extra = 0
    fields = ('concept', 'currency', 'amount', 'is_percentage')


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = (
        'contract_number',
        'tenant',
        'property_unit',
        'start_date',
        'end_date',
        'status',
        'security_deposit',
        'security_deposit_paid',
        'company',
    )
    list_filter = ('status', 'security_deposit_paid', 'company', 'start_date', 'end_date')
    search_fields = (
        'contract_number',
        'tenant__business_name',
        'tenant__tax_id',
        'property_unit__code',
        'property_unit__name',
    )
    raw_id_fields = ('tenant', 'property_unit', 'renewed_from')
    readonly_fields = (
        'contract_number',
        'end_date',
        'created_by',
        'terminated_by',
        'terminated_at',
        'created_at',
        'updated_at',
    )
    inlines = [ContractFeeInline]

    fieldsets = (
        ('Información Principal', {
            'fields': (
                'company',
                'contract_number',
                'status',
                'tenant',
                'property_unit',
                'renewed_from',
            )
        }),
        ('Vigencia (Cierre Fijo 31 de Diciembre)', {
            'fields': ('start_date', 'end_date')
        }),
        ('Depósito de Garantía por Daños', {
            'fields': (
                'security_deposit',
                'security_deposit_currency',
                'security_deposit_paid',
            )
        }),
        ('Cláusulas y Condiciones', {
            'fields': ('terms_and_conditions',)
        }),
        ('Auditoría y Revocación', {
            'fields': (
                'created_by',
                'terminated_by',
                'terminated_at',
                'termination_reason',
                'created_at',
                'updated_at',
            )
        }),
    )

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related(
            'tenant', 'property_unit', 'company', 'security_deposit_currency'
        )
        if request.user.is_superuser:
            return qs
        return qs.filter(
            company__memberships__user=request.user,
            company__memberships__is_active=True
        ).distinct()

    def save_model(self, request, obj, form, change):
        if not change and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)