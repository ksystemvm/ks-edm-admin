from rest_framework import permissions


class IsAdminRole(permissions.BasePermission):
    """Permite el acceso únicamente a usuarios con rol ADMINISTRADOR o Superusuarios."""
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            (request.user.role == 'ADMIN' or request.user.is_superuser)
        )


class IsSupervisorOrAdmin(permissions.BasePermission):
    """Permite el acceso a SUPERVISORES y ADMINISTRADORES."""
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            (request.user.role in ['ADMIN', 'SUPERVISOR'] or request.user.is_superuser)
        )


class IsSellerOrReadOnly(permissions.BasePermission):
    """Permite lectura a cualquier autenticado, pero solo VENDEDORES o superiores pueden modificar."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:  # GET, HEAD, OPTIONS
            return True
        return request.user.role in ['ADMIN', 'SUPERVISOR', 'SELLER'] or request.user.is_superuser


class IsSellerOrUpdateOnly(permissions.BasePermission):
    """Permite lectura, actualización de registros y roles específicos pueden crear y/o eliminar registros"""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        allowed_methods = list(permissions.SAFE_METHODS) + ['PUT', 'PATCH']
        if request.method in allowed_methods:
            return True
        if request.method == 'POST' and request.user.role in ['ADMIN', 'SUPERVISOR', 'SELLER']:
            return True
        if request.method == 'DELETE' and request.user.role in ['ADMIN', 'SUPERVISOR']:
            return True
        return request.user.role in ['ADMIN', 'SUPERVISOR'] or request.user.is_superuser


class IsSameCompanyObject(permissions.BasePermission):
    """
    Garantiza que un usuario solo pueda ver/modificar objetos de su misma empresa (Seguridad a nivel de objeto).
    """
    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser:
            return True
        
        # Evalúa si el objeto tiene atributo directo o indirecto de empresa
        company = getattr(obj, 'company', None)
        if company is None and hasattr(obj, 'building'):
            company = obj.building.company
        if company is None and hasattr(obj, 'invoice'):
            company = obj.invoice.company

        return company == request.user.company

    

# from rest_framework.permissions import BasePermission
# from apps.authentication.models import UserRole


# class IsAdministrator(BasePermission):
#     """Permite el acceso exclusivo a usuarios con rol de Administrador."""

#     def has_permission(self, request, view):
#         return (
#             request.user.is_authenticated
#             and request.user.role == UserRole.ADMINISTRATOR
#         )


# class IsSupervisorOrAdmin(BasePermission):
#     """Permite el acceso a Supervisores y Administradores."""

#     def has_permission(self, request, view):
#         return request.user.is_authenticated and request.user.role in [
#             UserRole.ADMINISTRATOR,
#             UserRole.SUPERVISOR,
#             UserRole.MANAGER,
#             UserRole.OWNER,
#         ]


# class IsStaffOrAbove(BasePermission):
#     """Permite el acceso a Vendedores, Supervisores y Administradores."""

#     def has_permission(self, request, view):
#         return request.user.is_authenticated and request.user.role in [
#             UserRole.ADMINISTRATOR,
#             UserRole.SUPERVISOR,
#             UserRole.MANAGER,
#             UserRole.OWNER,
#             UserRole.SALESPERSON,
#             UserRole.STAFF,
#         ]


# class IsSalesPersonOrAbove(BasePermission):
#     """Permite el acceso a Vendedores, Supervisores y Administradores."""

#     def has_permission(self, request, view):
#         return request.user.is_authenticated and request.user.role in [
#             UserRole.ADMINISTRATOR,
#             UserRole.SUPERVISOR,
#             UserRole.MANAGER,
#             UserRole.OWNER,
#             UserRole.SALESPERSON,
#             UserRole.STAFF,
#         ]


# class HasCompanyContext(BasePermission):
#     """Valida que el usuario tenga una empresa asignada o enviada en los encabezados."""

#     def has_permission(self, request, view):
#         return request.user.is_authenticated and (
#             request.user.company is not None
#             or request.headers.get("X-Company-ID") is not None
#         )