from core.mixins import CompanyScopedViewSet
from rest_framework import viewsets, permissions
from apps.authentication.permissions import IsSameCompanyObject, IsSellerOrReadOnly
from apps.register.models import Person, Tenant, Provider
from apps.register.serializers import PersonSerializer, TenantSerializer, ProviderSerializer


class PersonViewSet(CompanyScopedViewSet):
    """ViewSet para personas físicas (Clientes, Propietarios, Representantes)."""
    queryset = Person.objects.all()
    serializer_class = PersonSerializer
    permission_classes = [permissions.IsAuthenticated, IsSameCompanyObject, IsSellerOrReadOnly]
    filterset_fields = ['person_type']
    search_fields = ['first_name', 'last_name', 'personal_id', 'email', 'phone']
    ordering_fields = ['first_name', 'last_name']
    ordering = ['first_name', 'last_name']


class TenantViewSet(CompanyScopedViewSet):
    """ViewSet para Arrendatarios / Inquilinos."""
    queryset = Tenant.objects.select_related('legal_representative', 'company').all()
    serializer_class = TenantSerializer
    permission_classes = [permissions.IsAuthenticated, IsSameCompanyObject, IsSellerOrReadOnly]
    filterset_fields = ['is_corporate']
    search_fields = ['business_name', 'tax_id', 'email', 'phone']
    ordering_fields = ['business_name']


class ProviderViewSet(CompanyScopedViewSet):
    """ViewSet para Proveedores de Servicios."""
    queryset = Provider.objects.select_related('contact_person', 'company').all()
    serializer_class = ProviderSerializer
    permission_classes = [permissions.IsAuthenticated, IsSameCompanyObject, IsSellerOrReadOnly]
    filterset_fields = ['company', 'service_type']
    search_fields = ['name', 'tax_id', 'service_type']
    ordering_fields = ['name']