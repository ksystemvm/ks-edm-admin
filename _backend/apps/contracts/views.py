from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response

from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyAdmin, IsCompanyStaffOrReadOnly

from apps.contracts.models import Contract, ContractStatus
from apps.contracts.serializers import (
    ContractRenewSerializer,
    ContractRevokeSerializer,
    ContractSerializer,
)
from apps.contracts.services import ContractService


class ContractViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Contratos de Arrendamiento:
    - Creación con cierre fijo al 31 de diciembre y correlativo mensual AAAA/MM/0001.
    - Renovación manual mediante POST /api/contracts/{id}/renew/.
    - Revocación por incumplimiento mediante POST /api/contracts/{id}/revoke/ (solo Admin/Superuser).
    """
    queryset = (
        Contract.objects
        .select_related(
            'tenant',
            'property_unit',
            'property_unit__floor',
            'property_unit__floor__building',
            'security_deposit_currency',
            'renewed_from',
            'created_by',
            'terminated_by',
            'company',
        )
        .prefetch_related('fees', 'fees__currency')
        .all()
    )
    serializer_class = ContractSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        'status',
        'tenant',
        'property_unit',
        'property_unit__floor__building',
        'security_deposit_paid',
    ]
    search_fields = [
        'contract_number',
        'tenant__business_name',
        'tenant__tax_id',
        'property_unit__code',
        'property_unit__name',
    ]
    ordering_fields = ['start_date', 'end_date', 'contract_number', 'created_at']
    ordering = ['-start_date', '-contract_number']

    def get_permissions(self):
        if self.action in ['revoke', 'destroy']:
            return [IsCompanyAdmin()]
        return super().get_permissions()

    def perform_destroy(self, instance):
        """Solo permite eliminar contratos en estado Borrador; los demás deben revocarse."""
        if instance.status != ContractStatus.DRAFT:
            raise DRFValidationError(
                "Solo se pueden eliminar contratos en estado Borrador. "
                "Para cancelar un contrato activo utiliza la acción de revocación."
            )
        instance.delete()

    @action(detail=True, methods=['post'], url_path='renew')
    def renew(self, request, pk=None):
        """
        POST /api/contracts/{id}/renew/
        Aplica la renovación manual de un contrato generando un nuevo registro
        vinculado al anterior con vencimiento al 31 de diciembre del año indicado.
        """
        previous_contract = self.get_object()
        input_serializer = ContractRenewSerializer(
            data=request.data,
            context={'request': request}
        )
        input_serializer.is_valid(raise_exception=True)

        try:
            new_contract = ContractService.renew_contract(
                previous_contract=previous_contract,
                new_start_date=input_serializer.validated_data['start_date'],
                fees_data=input_serializer.validated_data.get('fees'),
                terms_and_conditions=input_serializer.validated_data.get('terms_and_conditions'),
                user=request.user,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )

        output_serializer = self.get_serializer(new_contract)
        return Response(output_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='revoke')
    def revoke(self, request, pk=None):
        """
        POST /api/contracts/{id}/revoke/
        Revoca el contrato por incumplimiento de cláusulas y libera la propiedad.
        Restringido a Administradores de la empresa y Superusuarios.
        """
        contract = self.get_object()
        input_serializer = ContractRevokeSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)

        try:
            revoked_contract = ContractService.revoke_contract(
                contract=contract,
                user=request.user,
                reason=input_serializer.validated_data['reason'],
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )

        output_serializer = self.get_serializer(revoked_contract)
        return Response(output_serializer.data, status=status.HTTP_200_OK)