from core.mixins import CompanyScopedViewSet
from rest_framework import viewsets, permissions
from apps.authentication.permissions import IsSameCompanyObject, IsSellerOrReadOnly, IsSupervisorOrAdmin
from apps.contracts.models import Contract
from apps.contracts.serializers import ContractSerializer
from apps.contracts.filters import ContractFilter


class ContractViewSet(CompanyScopedViewSet):
    """ViewSet para la gestión operacional de Contratos de Alquiler."""
    queryset = Contract.objects.select_related('tenant', 'property', 'company', 'currency').all()
    serializer_class = ContractSerializer
    filterset_class = ContractFilter
    search_fields = ['contract_number', 'tenant__business_name', 'tenant__tax_id', 'property__code']
    ordering_fields = ['created_at', 'start_date', 'end_date', 'rent_amount']
    ordering = ['-created_at']

    def get_permissions(self):
        # Eliminación o rescisión reservada para Administradores y Supervisores
        if self.action == 'destroy':
            return [permissions.IsAuthenticated(), IsSameCompanyObject(), IsSupervisorOrAdmin()]
        # Creación y edición permitida a Vendedores, Supervisores y Administradores
        elif self.action in ['create', 'update', 'partial_update']:
            return [permissions.IsAuthenticated(), IsSameCompanyObject(), IsSellerOrReadOnly()]
        return [permissions.IsAuthenticated(), IsSameCompanyObject()]