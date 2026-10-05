from django.contrib import admin
from apps.register.models import Person, Tenant, Provider


@admin.register(Person)
class PersonAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'personal_id', 'person_type', 'company', 'phone', 'email')
    list_filter = ('person_type', 'company')
    search_fields = ('first_name', 'last_name', 'personal_id', 'email')

    def full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"
    full_name.short_description = "Nombre Completo"

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()


@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ('business_name', 'tax_id', 'legal_representative', 'company', 'is_corporate', 'phone')
    list_filter = ('is_corporate', 'company')
    search_fields = ('business_name', 'tax_id', 'legal_representative__first_name', 'legal_representative__last_name')
    raw_id_fields = ('legal_representative',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()


@admin.register(Provider)
class ProviderAdmin(admin.ModelAdmin):
    list_display = ('name', 'tax_id', 'service_type', 'company', 'contact_person', 'phone')
    list_filter = ('service_type', 'company')
    search_fields = ('name', 'tax_id', 'service_type')
    raw_id_fields = ('contact_person',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()