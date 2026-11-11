from django.contrib import admin
from apps.register.models import Person, Tenant, Provider, ProviderCategory


@admin.register(Person)
class PersonAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'personal_id', 'person_type', 'company', 'phone', 'email', 'is_active')
    list_filter = ('person_type', 'is_active', 'company')
    search_fields = ('first_name', 'last_name', 'personal_id', 'email')

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(company__memberships__user=request.user, company__memberships__is_active=True).distinct()


@admin.register(Tenant)
class TenantAdmin(admin.ModelAdmin):
    list_display = ('business_name', 'tax_id', 'legal_representative', 'company', 'is_corporate', 'phone', 'is_active')
    list_filter = ('is_corporate', 'is_active', 'company')
    search_fields = ('business_name', 'tax_id', 'legal_representative__first_name', 'legal_representative__last_name')
    raw_id_fields = ('legal_representative',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(company__memberships__user=request.user, company__memberships__is_active=True).distinct()


@admin.register(ProviderCategory)
class ProviderCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'company')
    list_filter = ('company',)
    search_fields = ('name',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(company__memberships__user=request.user, company__memberships__is_active=True).distinct()


@admin.register(Provider)
class ProviderAdmin(admin.ModelAdmin):
    list_display = ('name', 'tax_id', 'category', 'company', 'contact_person', 'phone', 'is_active')
    list_filter = ('category', 'is_active', 'company')
    search_fields = ('name', 'tax_id', 'category__name')
    raw_id_fields = ('contact_person',)

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        return qs.filter(company__memberships__user=request.user, company__memberships__is_active=True).distinct()