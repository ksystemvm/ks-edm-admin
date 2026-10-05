from core.mixins import CompanyScopedViewSet
from rest_framework import viewsets, permissions
from apps.authentication.permissions import IsSameCompanyObject, IsSellerOrReadOnly, IsSupervisorOrAdmin
from apps.building.models import Building, Floor, Property, Price
from apps.building.serializers import (
    BuildingSerializer, FloorSerializer, PropertySerializer, PriceSerializer
)
from apps.building.filters import PropertyFilter


class BuildingViewSet(CompanyScopedViewSet):
    """ViewSet para Edificios y Centros Comerciales con aislamiento multiempresa y permisos por rol."""
    queryset = Building.objects.prefetch_related('floors__properties').all()
    serializer_class = BuildingSerializer
    filterset_fields = ['is_active', 'code']
    search_fields = ['name', 'code', 'address']
    ordering_fields = ['name', 'code', 'created_at']
    ordering = ['-created_at']

    def get_permissions(self):
        # Solo Supervisores o Administradores pueden crear, modificar o eliminar edificios
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsSameCompanyObject(), IsSupervisorOrAdmin()]
        return [permissions.IsAuthenticated(), IsSameCompanyObject()]


class FloorViewSet(CompanyScopedViewSet):
    """ViewSet para Niveles / Pisos del edificio."""
    queryset = Floor.objects.select_related('building').prefetch_related('properties').all()
    serializer_class = FloorSerializer
    filterset_fields = ['building', 'number']
    search_fields = ['building', 'name', 'number']
    ordering_fields = ['building', 'number', 'name']
    ordering = ['building', 'number']


class PropertyViewSet(CompanyScopedViewSet):
    """ViewSet para Locales, Oficinas y Depósitos."""
    queryset = Property.objects.select_related('floor__building').select_related('price_structure').all()
    serializer_class = PropertySerializer
    filterset_class = PropertyFilter
    search_fields = ['code', 'description', 'floor__building__name']
    ordering_fields = ['code', 'area_sqm', 'status']
    ordering = ['code']


class PriceViewSet(CompanyScopedViewSet):
    """ViewSet para estructurar o actualizar tarifas de locales."""
    queryset = Price.objects.select_related('property', 'currency').all()
    serializer_class = PriceSerializer
    permission_classes = [permissions.IsAuthenticated, IsSameCompanyObject, IsSupervisorOrAdmin]
    filterset_fields = ['currency']
    search_fields = ['properties__code']
    ordering_fields = ['properties', 'currency', 'rent_amount', 'maintenance_fee', 'surveillance_fee', 'late_fee_percentage']
    ordering = ['properties']

    

# from rest_framework import viewsets, filters
# # from django_filters.rest_framework import DjangoFilterBackend
# from django.http import JsonResponse
# from django.db.models import Value, CharField
# from django.db.models.functions import Concat
# from rest_framework.permissions import IsAuthenticated, IsAdminUser

# from apps.authentication.permissions import (
#     IsAdministrator, IsSalesPersonOrAbove, IsStaffOrAbove, IsSupervisorOrAdmin
# )

# from apps.building.models import (
#     Building, Floor, Property, Price
# )
# from apps.building.serializers import (
#     BuildingSerializer,
#     FloorSerializer,
#     PropertySerializer,
#     PriceSerializer,
# )

# class BuildingViewSet(viewsets.ModelViewSet):
#     queryset = Building.objects.all()
#     serializer_class = BuildingSerializer
#     permission_classes = [IsAuthenticated, IsAdministrator]

#     filter_backends = [filters.OrderingFilter, filters.SearchFilter]
#     search_fields = ['name', 'tax_id']
#     ordering_fields = ['name', 'tax_id', 'currency_details__iso', 'id']
#     ordering = ['name']


# class FloorViewSet(viewsets.ModelViewSet):
#     queryset = Floor.objects.all()
#     serializer_class = FloorSerializer
#     permission_classes = [IsAuthenticated, IsAdministrator]

#     filter_backends = [filters.OrderingFilter, filters.SearchFilter]
#     search_fields = ['name', 'code', 'number']
#     ordering_fields = ['name', 'code', 'number', 'id', 'building__name']
#     ordering = ['code', 'building__name']


# class PropertyViewSet(viewsets.ModelViewSet):
#     queryset = Property.objects.all()
#     serializer_class = PropertySerializer
#     permission_classes = [IsAuthenticated, IsAdministrator]

#     filter_backends = [filters.OrderingFilter, filters.SearchFilter]
#     search_fields = ['building__name', 'floor__code', 'name', 'number']
#     ordering_fields = ['type', 'name', 'status', 'number', 'id', 'building__name', 'floor__number']
#     ordering = ['name', 'number', 'building__name']



