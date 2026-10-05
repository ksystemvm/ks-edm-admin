from django.contrib import admin
from apps.building.models import Building, Floor, Property, Price


class FloorInline(admin.TabularInline):
    model = Floor
    extra = 1


@admin.register(Building)
class BuildingAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'company', 'total_floors', 'is_active', 'created_at')
    list_filter = ('is_active', 'company')
    search_fields = ('name', 'code', 'address')
    inlines = [FloorInline]

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()


class PriceInline(admin.StackedInline):
    model = Price
    extra = 0


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ('code', 'get_building', 'floor__name', 'status')
    list_filter = ('status', 'property_type', 'floor__building')
    search_fields = ('code', 'floor__building__name', 'description')
    inlines = [PriceInline]

    def get_building(self, obj):
        return obj.floor.building.name
    get_building.short_description = "Edificio / C.C."

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(floor__building__company=request.user.company)
        return qs.none()


@admin.register(Price)
class PriceAdmin(admin.ModelAdmin):
    list_display = ('properties', 'currency', 'rent_amount', 'maintenance_fee', 'surveillance_fee', 'total_monthly_fee')
    list_filter = ('currency',)
    search_fields = ('property__code', 'property__floor__building__name')

    def total_monthly_fee(self, obj):
        return f"{obj.total_monthly_fee} {obj.currency.code}"
    total_monthly_fee.short_description = "Monto Total Mensual"