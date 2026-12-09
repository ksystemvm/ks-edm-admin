# core/permissions.py
from rest_framework import permissions
from apps.authentication.models import UserRole


class BaseCompanyRolePermission(permissions.BasePermission):
    """Clase base para validar roles dentro de la empresa activa."""
    allowed_roles = []

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_superuser:
            return True
        return bool(
            getattr(request, 'company', None)
            and getattr(request, 'current_role', None) in self.allowed_roles
        )


class IsCompanyAdmin(BaseCompanyRolePermission):
    """Solo Administradores de la empresa activa."""
    allowed_roles = [UserRole.ADMIN]


class IsCompanySupervisorOrAdmin(BaseCompanyRolePermission):
    """Supervisores y Administradores de la empresa activa."""
    allowed_roles = [UserRole.ADMIN, UserRole.SUPERVISOR]


class IsCompanyStaffOrReadOnly(BaseCompanyRolePermission):
    """
    Permite lectura a cualquier miembro activo de la empresa,
    pero escritura solo a Administradores, Supervisores o Vendedores.
    """
    allowed_roles = [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.SELLER]

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_superuser:
            return True
        if not getattr(request, 'company', None):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return getattr(request, 'current_role', None) in self.allowed_roles