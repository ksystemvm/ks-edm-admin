from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminRole(BasePermission):
    """Permite acceso exclusivo a usuarios con rol ADMIN o superusuarios."""
    message = "Esta acción requiere privilegios de Administrador."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.es_admin
        )


class IsOperadorOrAdminOrReadOnly(BasePermission):
    """
    - LECTURA: Solo métodos seguros (GET, HEAD, OPTIONS).
    - OPERADOR y ADMIN: Lectura y escritura (POST, PUT, PATCH, DELETE).
    """
    message = "Su rol de solo lectura no permite crear ni modificar registros."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.puede_editar