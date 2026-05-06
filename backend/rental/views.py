from rest_framework import viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Rental, Operations, CategoryOperations, RentalDetail
from .serializers import (
    RentalSerializer, OperationsSerializer, 
    CategoryOperationsSerializer, RentalDetailSerializer
)

class CategoryOperationsViewSet(viewsets.ModelViewSet):
    queryset = CategoryOperations.objects.all()
    serializer_class = CategoryOperationsSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['category']

class RentalViewSet(viewsets.ModelViewSet):
    queryset = Rental.objects.select_related('tenant', 'property').prefetch_related('rental_details').all()
    serializer_class = RentalSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['tenant', 'property', 'property__building'] # Útil: "Alquileres del Edificio X"

class RentalDetailViewSet(viewsets.ModelViewSet):
    """ Útil para ver deudas pendientes específicamente """
    queryset = RentalDetail.objects.all()
    serializer_class = RentalDetailSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['rental', 'period']

class OperationsViewSet(viewsets.ModelViewSet):
    queryset = Operations.objects.select_related('rental', 'category', 'currency').all().order_by('-operation_datetime')
    serializer_class = OperationsSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['rental', 'category__operation_type', 'target_period']