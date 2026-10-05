import django_filters
from apps.contracts.models import Contract


class ContractFilter(django_filters.FilterSet):
    """Filtros avanzados para el módulo de Contratos de Arrendamiento."""
    start_date_gte = django_filters.DateFilter(
        field_name='start_date', lookup_expr='gte', label='Fecha inicio (Desde)'
    )
    start_date_lte = django_filters.DateFilter(
        field_name='start_date', lookup_expr='lte', label='Fecha inicio (Hasta)'
    )
    end_date_gte = django_filters.DateFilter(
        field_name='end_date', lookup_expr='gte', label='Fecha finalización (Desde)'
    )
    end_date_lte = django_filters.DateFilter(
        field_name='end_date', lookup_expr='lte', label='Fecha finalización (Hasta)'
    )
    min_rent = django_filters.NumberFilter(
        field_name='rent_amount', lookup_expr='gte', label='Canon mínimo'
    )
    max_rent = django_filters.NumberFilter(
        field_name='rent_amount', lookup_expr='lte', label='Canon máximo'
    )

    class Meta:
        model = Contract
        fields = [
            'company', 'tenant', 'properties', 'status', 'currency',
            'start_date_gte', 'start_date_lte',
            'end_date_gte', 'end_date_lte',
            'min_rent', 'max_rent'
        ]