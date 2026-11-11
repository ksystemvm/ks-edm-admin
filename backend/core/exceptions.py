from django.db import IntegrityError
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status


def custom_exception_handler(exc, context):
    """Manejador global de excepciones con soporte para errores de validación e integridad."""
    response = exception_handler(exc, context)

    # Captura de errores de base de datos no controlados por DRF (ej. restricciones de clave única)
    if response is None and isinstance(exc, IntegrityError):
        error_msg = str(exc).lower()
        detail_msg = "Conflicto de integridad en la base de datos."
        if "unique" in error_msg or "duplicate" in error_msg:
            detail_msg = "Ya existe un registro con estos datos identificadores para la empresa actual."

        return Response(
            {
                "success": False,
                "status_code": status.HTTP_400_BAD_REQUEST,
                "error_type": "IntegrityError",
                "message": detail_msg,
                "errors": {"detail": detail_msg}
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if response is not None:
        custom_response_data = {
            "success": False,
            "status_code": response.status_code,
            "error_type": exc.__class__.__name__,
            "message": "Ha ocurrido un error al procesar la solicitud.",
            "errors": {}
        }

        if response.status_code == status.HTTP_401_UNAUTHORIZED:
            custom_response_data["message"] = "No se han proporcionado credenciales de autenticación válidas."
        elif response.status_code == status.HTTP_403_FORBIDDEN:
            custom_response_data["message"] = "No tiene permisos suficientes para realizar esta acción."
        elif response.status_code == status.HTTP_404_NOT_FOUND:
            custom_response_data["message"] = "El recurso solicitado no fue encontrado."
        elif response.status_code == status.HTTP_400_BAD_REQUEST:
            custom_response_data["message"] = "Los datos enviados contienen errores de validación."

        if isinstance(response.data, dict):
            custom_response_data["errors"] = response.data
        elif isinstance(response.data, list):
            custom_response_data["errors"] = {"non_field_errors": response.data}
        else:
            custom_response_data["errors"] = {"detail": str(response.data)}

        response.data = custom_response_data

    return response