from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import exceptions, filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.mixins import CompanyScopedViewSetMixin
from core.permissions import IsCompanyStaffOrReadOnly

from apps.register.models import Person, Tenant, Provider
from apps.register.serializers import PersonSerializer, TenantSerializer, ProviderSerializer


class PersonViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para personas físicas (Clientes, Propietarios, Representantes)."""
    queryset = Person.objects.all().order_by('first_name', 'last_name')
    serializer_class = PersonSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['person_type', 'is_active']
    search_fields = ['first_name', 'last_name', 'personal_id', 'email', 'phone']
    ordering_fields = ['first_name', 'last_name']
    ordering = ['first_name', 'last_name']


class TenantViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para Arrendatarios / Inquilinos."""
    queryset = Tenant.objects.select_related('legal_representative', 'company').all()
    serializer_class = TenantSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['is_corporate']
    search_fields = ['business_name', 'tax_id', 'email', 'phone', 'legal_representative_detail']
    ordering_fields = ['business_name']


class ProviderViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """ViewSet para Proveedores de Servicios."""
    queryset = Provider.objects.select_related('contact_person', 'company').all()
    serializer_class = ProviderSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['type']
    search_fields = ['name', 'tax_id', 'type', 'contact_person_detail']
    ordering_fields = ['name']