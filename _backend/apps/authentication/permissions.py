from rest_framework import permissions
from apps.authentication.models import UserRole


class IsPlatformSuperAdmin(permissions.BasePermission):
    """Permiso exclusivo para administradores globales del SaaS."""
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and
            (request.user.is_superuser or request.user.role == UserRole.ADMIN)
        )
    

class IsAdminRole(permissions.BasePermission):
    """Permite el acceso únicamente a usuarios con rol ADMINISTRADOR o Superusuarios."""
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            (request.user.role == UserRole.ADMIN or request.user.is_superuser)
        )


class IsSupervisorOrAdmin(permissions.BasePermission):
    """Permite el acceso a SUPERVISORES y ADMINISTRADORES."""
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            (request.user.role in [UserRole.ADMIN, UserRole.SUPERVISOR] or request.user.is_superuser)
        )


class IsSellerOrReadOnly(permissions.BasePermission):
    """Permite lectura a cualquier autenticado, pero solo VENDEDORES o superiores pueden modificar."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:  # GET, HEAD, OPTIONS
            return True
        return request.user.role in [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.SELLER] or request.user.is_superuser


class IsSellerOrUpdateOnly(permissions.BasePermission):
    """Permite lectura, actualización de registros y roles específicos pueden crear y/o eliminar registros"""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        allowed_methods = list(permissions.SAFE_METHODS) + ['PUT', 'PATCH']
        if request.method in allowed_methods:
            return True
        if request.method == 'POST' and request.user.role in [UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.SELLER]:
            return True
        if request.method == 'DELETE' and request.user.role in [UserRole.ADMIN, UserRole.SUPERVISOR]:
            return True
        return request.user.role in [UserRole.ADMIN, UserRole.SUPERVISOR] or request.user.is_superuser


