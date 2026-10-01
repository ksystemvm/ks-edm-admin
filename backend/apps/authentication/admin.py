from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from apps.authentication.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Configuración para la gestión de usuarios con soporte multi-empresa y roles (RBAC)[cite: 1]."""

    list_display = (
        "username",
        "email",
        "first_name",
        "last_name",
        "company",
        "role",
        "is_email_verified",
        "is_staff",
    )
    list_filter = (
        "role",
        "company",
        "is_email_verified",
        "is_staff",
        "is_superuser",
        "is_active",
    )
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)

    # Inclusión de los campos personalizados en los formularios de edición y creación
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Información Multi-Empresa y Roles",
            {
                "fields": ("company", "role", "is_email_verified"),
            },
        ),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        (
            "Información Multi-Empresa y Roles",
            {
                "fields": ("company", "role", "is_email_verified"),
            },
        ),
    )