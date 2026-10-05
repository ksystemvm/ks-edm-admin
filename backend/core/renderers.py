from rest_framework.renderers import JSONRenderer


class CustomJSONRenderer(JSONRenderer):
    """
    Formatea las respuestas exitosas para mantener simetría con las de error.
    """
    def render(self, data, accepted_media_type=None, renderer_context=None):
        status_code = renderer_context['response'].status_code

        # Si ya es un error formateado por custom_exception_handler, lo deja pasar
        if isinstance(data, dict) and "success" in data:
            return super().render(data, accepted_media_type, renderer_context)

        response_structure = {
            "success": True if status_code < 400 else False,
            "status_code": status_code,
            "message": "Operación realizada con éxito.",
            "data": data
        }

        return super().render(response_structure, accepted_media_type, renderer_context)