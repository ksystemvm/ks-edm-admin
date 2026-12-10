from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyStaffOrReadOnly, IsCompanySupervisorOrAdmin
from apps.building.models import Building, Floor, Property, Price, PriceHistory
from apps.building.serializers import (
    BuildingSerializer,
    FloorSerializer,
    PropertySerializer,
    PriceSerializer,
    PriceHistorySerializer
)
from apps.building.services import PriceService


class BuildingViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Edificios y Complejos Inmobiliarios.
    """
    queryset = (
        Building.objects
        .select_related('owner', 'company')
        .prefetch_related('floors', 'floors__properties')
        .all()
    )
    serializer_class = BuildingSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['owner']
    search_fields = ['name', 'code', 'address', 'owner__first_name', 'owner__last_name']
    ordering_fields = ['name', 'code', 'total_floors']
    ordering = ['name']


class FloorViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Niveles y Pisos por Edificio.
    """
    queryset = (
        Floor.objects
        .select_related('building', 'building__owner', 'company')
        .prefetch_related('properties')
        .all()
    )
    serializer_class = FloorSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['building', 'type']
    search_fields = ['code', 'building__name', 'building__code']
    ordering_fields = ['order', 'number']
    ordering = ['building', 'order']


class PropertyViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Locales, Oficinas y Depósitos.
    """
    queryset = (
        Property.objects
        .select_related(
            'floor', 
            'floor__building', 
            'price_structure', 
            'price_structure__currency', 
            'company'
        )
        .all()
    )
    serializer_class = PropertySerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['floor__building', 'floor', 'type', 'status', 'bathroom']
    search_fields = ['code', 'name', 'floor__building__name', 'floor__code']
    ordering_fields = ['code', 'number', 'area_sqm', 'status']
    ordering = ['floor', 'type', 'number']


class PriceViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Estructuras de Precios y Gastos Operativos por Inmueble.
    """
    queryset = (
        Price.objects
        .select_related(
            'property', 
            'property__floor', 
            'property__floor__building', 
            'currency', 
            'company'
        )
        .all()
    )
    serializer_class = PriceSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['currency', 'property__floor__building']
    search_fields = ['property__code', 'property__name', 'currency__code']
    ordering_fields = ['rent_amount', 'maintenance_fee', 'surveillance_fee']
    ordering = ['property']

    def update(self, request, *args, **kwargs):
        """
        Sobrescribe la actualización (PUT/PATCH) para delegar 
        el registro del histórico al servicio.
        """
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # 1. El serializador valida que los tipos de datos y restricciones sean correctos
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        # 2. Se extraen los datos validados y los datos de contexto
        new_amount = serializer.validated_data.get('amount', instance.amount)
        new_currency = serializer.validated_data.get('currency', instance.currency)
        reason = request.data.get('change_reason', 'Ajuste general vía API')

        # 3. Se invoca explícitamente el servicio
        updated_instance = PriceService.update_price_with_history(
            price_instance=instance,
            new_amount=new_amount,
            new_currency=new_currency,
            user=request.user,            # Permite saber quién hizo el cambio
            reason=reason
        )

        # 4. Se devuelve la respuesta serializada
        output_serializer = self.get_serializer(updated_instance)
        return Response(output_serializer.data, status=status.HTTP_200_OK)


class PriceHistoryViewSet(CompanyScopedViewSetMixin, viewsets.ReadOnlyModelViewSet):
    """
    Consulta de auditoría histórica de precios por propiedad, concepto y fechas.
    Restringido a Supervisores y Administradores de la empresa.
    """
    queryset = PriceHistory.objects.select_related('property', 'currency', 'changed_by', 'company').all()
    serializer_class = PriceHistorySerializer
    permission_classes = [IsCompanySupervisorOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['property', 'concept', 'currency', 'valid_from']
    search_fields = ['property__code', 'property__name', 'change_reason', 'changed_by__username']
    ordering_fields = ['valid_from', 'created_at', 'new_amount']
    ordering = ['-valid_from', '-created_at']