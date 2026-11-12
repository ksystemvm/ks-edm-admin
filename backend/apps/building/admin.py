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
        """Si el usuario no es superusuario/admin global, solo ve su empresa."""
        qs = super().get_queryset(request)
        if request.user.is_superuser or getattr(request.user, 'role', None) == 'ADMIN':
            return qs
        return qs.filter(memberships__user=request.user, memberships__is_active=True).distinct()


class PriceInline(admin.StackedInline):
    model = Price
    extra = 0


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ('code', 'get_building', 'floor__code', 'status')
    list_filter = ('status', 'type', 'floor__building')
    search_fields = ('code', 'floor__building__name', 'description')
    inlines = [PriceInline]

    def get_building(self, obj):
        return obj.floor.building.name
    get_building.short_description = "Edificio / C.C."

    def get_queryset(self, request):
        """Si el usuario no es superusuario/admin global, solo ve su empresa."""
        qs = super().get_queryset(request)
        if request.user.is_superuser or getattr(request.user, 'role', None) == 'ADMIN':
            return qs
        return qs.filter(memberships__user=request.user, memberships__is_active=True).distinct()


@admin.register(Price)
class PriceAdmin(admin.ModelAdmin):
    list_display = ('property', 'concept', 'currency', 'amount', 'is_percentage', 'description', 'updated_at')
    list_filter = ('concept', 'currency', 'is_percentage')
    search_fields = ('property__code', 'property__floor__building__name', 'concept')

    def get_queryset(self, request):
        """Si el usuario no es superusuario/admin global, solo ve su empresa."""
        qs = super().get_queryset(request)
        if request.user.is_superuser or getattr(request.user, 'role', None) == 'ADMIN':
            return qs
        return qs.filter(memberships__user=request.user, memberships__is_active=True).distinct()
