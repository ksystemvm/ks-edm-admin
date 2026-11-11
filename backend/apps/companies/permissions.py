# apps/companies/permissions.py
from rest_framework import permissions
from apps.authentication.models import UserRole
from apps.companies.models import CompanyMember


class IsCompanyAdmin(permissions.BasePermission):
    """
    Permite el acceso únicamente a usuarios con rol ADMIN en la empresa activa
    (resuelto previamente por el CompanyContextMiddleware) o Superusuarios.
    """

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False

        if request.user.is_superuser:
            return True

        # Valida que la petición tenga empresa activa y que su rol sea ADMIN
        return bool(
            getattr(request, 'company', None) and 
            getattr(request, 'current_role', None) == UserRole.ADMIN
        )


class CanManageCompanies(permissions.BasePermission):
    """
    Permisos para el CRUD global de empresas:
    - Superusuarios y administradores globales: Control total (crear, editar, activar/desactivar y ver inactivas).
    - Administradores locales de empresa: Edición de su empresa asignada.
    - Usuarios regulares: Solo lectura de empresas donde tienen membresía activa.
    """

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False

        # Superusuario o Administrador global tienen acceso completo
        if request.user.is_superuser or getattr(request.user, 'role', None) == UserRole.ADMIN:
            return True

        # Métodos seguros (GET, HEAD, OPTIONS) permitidos para miembros autenticados
        if request.method in permissions.SAFE_METHODS:
            return True

        # Crear empresas reservado exclusivamente para superuser / admin global
        if view.action == 'create':
            return False

        return True

    def has_object_permission(self, request, view, obj):
        if request.user.is_superuser or getattr(request.user, 'role', None) == UserRole.ADMIN:
            return True

        if request.method in permissions.SAFE_METHODS:
            return obj.memberships.filter(user=request.user, is_active=True).exists()

        # Edición permitida si es administrador dentro de la empresa en cuestión
        return obj.memberships.filter(
            user=request.user,
            role=UserRole.ADMIN,
            is_active=True
        ).exists()


class IsTargetCompanyAdmin(permissions.BasePermission):
    """
    Verifica que el usuario solicitante sea Administrador de la empresa
    especificada en la URL (Company instance).
    """
    def has_object_permission(self, request, view, obj):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.is_superuser:
            return True

        # Valida que el usuario tenga rol ADMIN en la empresa del objeto evaluado
        return CompanyMember.objects.filter(
            company=obj,
            user=request.user,
            role=UserRole.ADMIN,
            is_active=True
        ).exists()