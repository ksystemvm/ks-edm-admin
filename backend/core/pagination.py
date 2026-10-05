from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response


class StandardResultsSetPagination(PageNumberPagination):
    """
    Paginación global estándar con parámetros configurables para el frontend.
    """
    page_size = 10
    page_size_query_param = 'page_size'  # Permite al frontend solicitar p. ej. ?page_size=25
    max_page_size = 100                 # Límite máximo para prevenir sobrecarga de memoria
    page_query_param = 'page'            # Parámetro del número de página (ej. ?page=2)

    def get_paginated_response(self, data):
        """
        Garantiza compatibilidad con el CustomJSONRenderer si está en uso.
        """
        return Response({
            'count': self.page.paginator.count,
            'total_pages': self.page.paginator.num_pages,
            'current_page': self.page.number,
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'results': data
        })