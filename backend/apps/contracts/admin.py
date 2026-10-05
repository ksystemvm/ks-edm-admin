from django.contrib import admin
from apps.contracts.models import Contract


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = (
        'contract_number', 'tenant', 'properties', 'company', 
        'start_date', 'end_date', 'rent_amount', 'status'
    )
    list_filter = ('status', 'company', 'currency', 'start_date', 'end_date')
    search_fields = ('contract_number', 'tenant__business_name', 'property__code')
    raw_id_fields = ('tenant', 'properties')
    date_hierarchy = 'start_date'
    readonly_fields = ('created_at',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()

    def has_delete_permission(self, request, obj=None):
        """Restringe la eliminación de contratos a Supervisores y Administradores."""
        if request.user.is_superuser:
            return True
        if request.user.role in ['ADMIN', 'SUPERVISOR']:
            return True
        return False