from django.contrib import admin
from apps.companies.models import Company, Currency, ExchangeRate, CompanyMember, CompanySettings


@admin.register(Currency)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'symbol', 'is_base', 'is_active')
    list_filter = ('is_base', 'is_active')
    search_fields = ('code', 'name')
    ordering = ('code',)


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'tax_id', 'phone', 'email', 'is_active', 'created_at')
    list_filter = ('is_active', 'created_at')
    search_fields = ('name', 'tax_id', 'email')
    readonly_fields = ('created_at',)

    def get_queryset(self, request):
        """Si el usuario no es superusuario/admin global, solo ve su empresa."""
        qs = super().get_queryset(request)
        if request.user.is_superuser or getattr(request.user, 'role', None) == 'ADMIN':
            return qs
        return qs.filter(memberships__user=request.user, memberships__is_active=True).distinct()

@admin.register(CompanyMember)
class CompanyMemberAdmin(admin.ModelAdmin):
    list_display = ('company', 'user', 'role', 'is_active')
    list_filter = ('user', 'is_active')
    search_fields = ('company', 'user') 
    ordering = ('company', 'user', 'role', 'is_active') 


@admin.register(ExchangeRate)
class ExchangeRateAdmin(admin.ModelAdmin):
    list_display = ('company', 'from_currency', 'to_currency', 'rate', 'date')
    list_filter = ('company', 'from_currency', 'to_currency', 'date')
    search_fields = ('company__name', 'from_currency__code', 'to_currency__code')
    date_hierarchy = 'date'

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(company__memberships__user=request.user, company__memberships__is_active=True).distinct()


@admin.register(CompanySettings)
class CompanySettingsAdmin(admin.ModelAdmin):
    list_display = (
        'company',
        'contract_expiration_policy',
        'default_contract_duration_months',
        'grace_days',
        'default_late_fee_percentage',
        'auto_apply_late_fees',
        'default_currency',
    )
    list_filter = ('contract_expiration_policy', 'auto_apply_late_fees', 'auto_expire_contracts')
    readonly_fields = ('created_at', 'updated_at')

    def get_queryset(self, request):
        qs = super().get_queryset(request).select_related('company', 'default_currency')
        if request.user.is_superuser:
            return qs
        return qs.filter(
            company__memberships__user=request.user,
            company__memberships__is_active=True,
        ).distinct()

