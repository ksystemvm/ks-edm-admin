import django_filters
from apps.building.models import Property


class PropertyFilter(django_filters.FilterSet):
    """Filtros avanzados para Unidades y Locales Comerciales."""
    min_area = django_filters.NumberFilter(
        field_name='area_sqm', lookup_expr='gte', label='Metraje mínimo (m²)'
    )
    max_area = django_filters.NumberFilter(
        field_name='area_sqm', lookup_expr='lte', label='Metraje máximo (m²)'
    )

    class Meta:
        model = Property
        fields = [
            'floor', 'property_type', 'status',
            'min_area', 'max_area'
        ]