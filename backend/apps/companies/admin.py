from django.contrib import admin
from apps.companies.models import Company, Currency, ExchangeRate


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
        if request.user.is_superuser or request.user.role == 'ADMIN':
            return qs
        if request.user.company:
            return qs.filter(id=request.user.company.id)
        return qs.none()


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
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()



# from django.contrib import admin
# from apps.companies.models import Company, Currency, ExchangeRate

# class ExchangeRateBaseInline(admin.TabularInline):
#     model = ExchangeRate
#     fk_name = 'currency_base'
#     extra = 1
#     fields = ('company', 'currency_exchange', 'date', 'rate')
#     verbose_name = "Tasa de cambio (Moneda Base)"
#     verbose_name_plural = "Tasas de cambio (Moneda Base)"

# class ExchangeRateExchangeInline(admin.TabularInline):
#     model = ExchangeRate
#     fk_name = 'currency_exchange'
#     extra = 1
#     fields = ('company', 'currency_base', 'date', 'rate')
#     verbose_name = "Tasa de cambio (Moneda de Cambio)"
#     verbose_name_plural = "Tasas de cambio (Moneda de Cambio)"

# @admin.register(Currency)
# class CurrencyAdmin(admin.ModelAdmin):
#     list_display = (
#         "iso",
#         "name",
#         "symbol"
#     )
#     search_fields = ('iso', 'name')
#     ordering = ('iso',)
#     inlines = [ExchangeRateBaseInline, ExchangeRateExchangeInline]

# @admin.register(Company)
# class CompanyAdmin(admin.ModelAdmin):
#     """Configuración del panel administrativo para la gestión de Empresas[cite: 1]."""

#     list_display = (
#         "name",
#         "tax_id",
#         "currency",
#         "is_active",
#     )
#     search_fields = ("name", "tax_id",)
#     ordering = ("name",)

# @admin.register(ExchangeRate)
# class ExchangeRateAdmin(admin.ModelAdmin):
#     list_display = (
#         "date",
#         "currency_base",
#         "currency_exchange",
#         "rate",
#         "company",
#     )
#     list_filter = ("company", "date", "currency_base", "currency_exchange")
#     search_fields = ('currency_base__iso', 'currency_exchange__iso', 'company__name',)
#     ordering = ('-date', 'currency_base', 'currency_exchange')
