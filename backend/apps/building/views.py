from rest_framework import viewsets, filters
# from django_filters.rest_framework import DjangoFilterBackend
from django.http import JsonResponse
from django.db.models import Value, CharField
from django.db.models.functions import Concat
from rest_framework.permissions import IsAuthenticated, IsAdminUser

from apps.authentication.permissions import (
    IsAdministrator, IsSalesPersonOrAbove, IsStaffOrAbove, IsSupervisorOrAdmin
)

from apps.building.models import (
    Building, Floor, Property, Price
)
from apps.building.serializers import (
    BuildingSerializer,
    FloorSerializer,
    PropertySerializer,
    PriceSerializer,
)

class BuildingViewSet(viewsets.ModelViewSet):
    queryset = Building.objects.all()
    serializer_class = BuildingSerializer
    permission_classes = [IsAuthenticated, IsAdministrator]

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ['name', 'tax_id']
    ordering_fields = ['name', 'tax_id', 'currency_details__iso', 'id']
    ordering = ['name']


class FloorViewSet(viewsets.ModelViewSet):
    queryset = Floor.objects.all()
    serializer_class = FloorSerializer
    permission_classes = [IsAuthenticated, IsAdministrator]

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ['name', 'code', 'number']
    ordering_fields = ['name', 'code', 'number', 'id', 'building__name']
    ordering = ['code', 'building__name']


class PropertyViewSet(viewsets.ModelViewSet):
    queryset = Property.objects.all()
    serializer_class = PropertySerializer
    permission_classes = [IsAuthenticated, IsAdministrator]

    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    search_fields = ['building__name', 'floor__code', 'name', 'number']
    ordering_fields = ['type', 'name', 'status', 'number', 'id', 'building__name', 'floor__number']
    ordering = ['name', 'number', 'building__name']



