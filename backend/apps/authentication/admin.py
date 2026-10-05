from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from apps.authentication.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'first_name', 'last_name', 'role', 'company', 'is_staff', 'is_active')
    list_filter = ('role', 'is_active', 'company', 'is_staff')
    search_fields = ('username', 'first_name', 'last_name', 'email', 'phone')
    ordering = ('username',)

    fieldsets = BaseUserAdmin.fieldsets + (
        ('Información Adicional del Sistema', {
            'fields': ('role', 'company', 'phone')
        }),
    )

    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Información Adicional del Sistema', {
            'fields': ('role', 'company', 'phone')
        }),
    )

    def get_queryset(self, request):
        """Filtra la lista de usuarios según el rol y la empresa del administrador."""
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.role == 'ADMIN' and request.user.company:
            return qs.filter(company=request.user.company)
        return qs.filter(id=request.user.id)


# from django.contrib import admin
# from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
# from apps.authentication.models import User


# @admin.register(User)
# class UserAdmin(BaseUserAdmin):
#     """Configuración para la gestión de usuarios con soporte multi-empresa y roles (RBAC)[cite: 1]."""

#     list_display = (
#         "username",
#         "email",
#         "first_name",
#         "last_name",
#         "phone",
#         "company",
#         "role",
#         "is_staff",
#     )
#     list_filter = (
#         "role",
#         "company",
#         "is_staff",
#         "is_superuser",
#         "is_active",
#     )
#     search_fields = ("username", "email", "first_name", "last_name")
#     ordering = ("username",)

#     # Inclusión de los campos personalizados en los formularios de edición y creación
#     fieldsets = BaseUserAdmin.fieldsets + (
#         (
#             "Información Multi-Empresa y Roles",
#             {
#                 "fields": ("company", "role"),
#             },
#         ),
#     )
#     add_fieldsets = BaseUserAdmin.add_fieldsets + (
#         (
#             "Información Multi-Empresa y Roles",
#             {
#                 "fields": ("company", "role"),
#             },
#         ),
#     )