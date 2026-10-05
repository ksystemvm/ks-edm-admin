from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status


def custom_exception_handler(exc, context):
    """
    Manejador global de excepciones para estandarizar el formato de error enviado al frontend.
    """
    response = exception_handler(exc, context)

    if response is not None:
        custom_response_data = {
            "success": False,
            "status_code": response.status_code,
            "error_type": exc.__class__.__name__,
            "message": "Ha ocurrido un error al procesar la solicitud.",
            "errors": {}
        }

        # Mensajes personalizados según código HTTP
        if response.status_code == status.HTTP_401_UNAUTHORIZED:
            custom_response_data["message"] = "No se han proporcionado credenciales de autenticación válidas."
        elif response.status_code == status.HTTP_403_FORBIDDEN:
            custom_response_data["message"] = "No tiene permisos suficientes para realizar esta acción."
        elif response.status_code == status.HTTP_404_NOT_FOUND:
            custom_response_data["message"] = "El recurso solicitado no fue encontrado."
        elif response.status_code == status.HTTP_400_BAD_REQUEST:
            custom_response_data["message"] = "Los datos enviados contienen errores de validación."

        # Asignar los errores detallados
        if isinstance(response.data, dict):
            custom_response_data["errors"] = response.data
        elif isinstance(response.data, list):
            custom_response_data["errors"] = {"non_field_errors": response.data}
        else:
            custom_response_data["errors"] = {"detail": str(response.data)}

        response.data = custom_response_data

    return response