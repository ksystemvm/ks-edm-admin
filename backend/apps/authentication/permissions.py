from rest_framework.permissions import BasePermission
from apps.authentication.models import UserRole


class IsAdministrator(BasePermission):
    """Permite el acceso exclusivo a usuarios con rol de Administrador."""

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == UserRole.ADMINISTRATOR
        )


class IsSupervisorOrAdmin(BasePermission):
    """Permite el acceso a Supervisores y Administradores."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPERVISOR,
            UserRole.MANAGER,
            UserRole.OWNER,
        ]


class IsStaffOrAbove(BasePermission):
    """Permite el acceso a Vendedores, Supervisores y Administradores."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPERVISOR,
            UserRole.MANAGER,
            UserRole.OWNER,
            UserRole.SALESPERSON,
            UserRole.STAFF,
        ]


class IsSalesPersonOrAbove(BasePermission):
    """Permite el acceso a Vendedores, Supervisores y Administradores."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in [
            UserRole.ADMINISTRATOR,
            UserRole.SUPERVISOR,
            UserRole.MANAGER,
            UserRole.OWNER,
            UserRole.SALESPERSON,
            UserRole.STAFF,
        ]


class HasCompanyContext(BasePermission):
    """Valida que el usuario tenga una empresa asignada o enviada en los encabezados."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and (
            request.user.company is not None
            or request.headers.get("X-Company-ID") is not None
        )