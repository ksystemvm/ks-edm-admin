from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import exceptions, filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyStaffOrReadOnly

from apps.register.models import (
    Person, 
    Tenant, 
    Provider,
    ProviderCategory
)

from apps.register.serializers import ( 
    PersonSerializer, 
    TenantSerializer, 
    ProviderSerializer,
    ProviderCategorySerializer,
)


class PersonViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para personas físicas (Clientes, Propietarios, Representantes)."""
    queryset = Person.objects.all().order_by('first_name', 'last_name')
    serializer_class = PersonSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['person_type', 'is_active']
    search_fields = ['first_name', 'last_name', 'personal_id', 'email', 'phone']
    ordering_fields = ['first_name', 'last_name', 'personal_id']
    ordering = ['first_name', 'last_name']


class TenantViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para Arrendatarios / Inquilinos."""
    queryset = Tenant.objects.select_related('legal_representative', 'company').all()
    serializer_class = TenantSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['is_corporate', 'is_active']
    search_fields = [
        'business_name', 
        'tax_id', 
        'email', 
        'phone', 
        'legal_representative__first_name', 
        'legal_representative__last_name', 
        'legal_representative__personal_id'
    ]
    ordering_fields = ['business_name', 'tax_id']
    ordering = ['business_name']


class ProviderCategoryViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = ProviderCategory.objects.all()
    serializer_class = ProviderCategorySerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = ['name', 'description']
    ordering = ['name']


class ProviderViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para Proveedores de Servicios."""
    queryset = Provider.objects.select_related('contact_person', 'category', 'company').all()
    serializer_class = ProviderSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'is_active']
    search_fields = [
        'name', 
        'tax_id', 
        'category__name',
        'contact_person__first_name', 
        'contact_person__last_name', 
        'contact_person__personal_id'
    ]
    ordering_fields = ['name', 'tax_id']
    ordering = ['name']