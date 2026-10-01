from django.contrib import admin
from apps.companies.models import Company, Currency, ExchangeRate

class ExchangeRateBaseInline(admin.TabularInline):
    model = ExchangeRate
    fk_name = 'currency_base'
    extra = 1
    fields = ('company', 'currency_exchange', 'date', 'rate')
    verbose_name = "Tasa de cambio (Moneda Base)"
    verbose_name_plural = "Tasas de cambio (Moneda Base)"

class ExchangeRateExchangeInline(admin.TabularInline):
    model = ExchangeRate
    fk_name = 'currency_exchange'
    extra = 1
    fields = ('company', 'currency_base', 'date', 'rate')
    verbose_name = "Tasa de cambio (Moneda de Cambio)"
    verbose_name_plural = "Tasas de cambio (Moneda de Cambio)"

@admin.register(Currency)
class CurrencyAdmin(admin.ModelAdmin):
    list_display = (
        "iso",
        "name",
        "symbol"
    )
    search_fields = ('iso', 'name')
    ordering = ('iso',)
    inlines = [ExchangeRateBaseInline, ExchangeRateExchangeInline]

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    """Configuración del panel administrativo para la gestión de Empresas[cite: 1]."""

    list_display = (
        "name",
        "tax_id",
        "currency",
        "is_active",
    )
    search_fields = ("name", "tax_id",)
    ordering = ("name",)

@admin.register(ExchangeRate)
class ExchangeRateAdmin(admin.ModelAdmin):
    list_display = (
        "date",
        "currency_base",
        "currency_exchange",
        "rate",
        "company",
    )
    list_filter = ("company", "date", "currency_base", "currency_exchange")
    search_fields = ('currency_base__iso', 'currency_exchange__iso', 'company__name',)
    ordering = ('-date', 'currency_base', 'currency_exchange')
