from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import ValidationError as DRFValidationError

from config.mixins import CompanyScopedSerializerMixin
from apps.companies.serializers import CurrencySerializer
from apps.register.serializers import TenantSerializer
from apps.building.serializers import PropertySummarySerializer
from apps.contracts.models import Contract, ContractFee, ContractStatus
from apps.contracts.services import ContractService


class ContractFeeSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """
    Serializador para las tarifas/cánones pactados dentro de un contrato.
    """
    concept_display = serializers.CharField(source='get_concept_display', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)

    class Meta:
        model = ContractFee
        fields = [
            'id',
            'concept',
            'concept_display',
            'currency',
            'currency_detail',
            'amount',
            'is_percentage',
        ]
        read_only_fields = ['id']


class ContractSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """
    Serializador principal de Contratos de Arrendamiento.
    - Calcula automáticamente end_date al 31 de diciembre y el correlativo mensual.
    - Permite enviar 'fees' para ajustar tarifas y actualizar PriceHistory.
    """
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    tenant_detail = TenantSerializer(source='tenant', read_only=True)
    property_unit_detail = PropertySummarySerializer(source='property_unit', read_only=True)
    security_deposit_currency_detail = CurrencySerializer(
        source='security_deposit_currency', read_only=True
    )
    renewed_from_number = serializers.CharField(
        source='renewed_from.contract_number', read_only=True
    )
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    terminated_by_name = serializers.CharField(source='terminated_by.get_full_name', read_only=True)

    fees = ContractFeeSerializer(many=True, required=False)
    price_change_reason = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        default="Actualización de canon al formalizar contrato"
    )

    class Meta:
        model = Contract
        fields = [
            'id',
            'contract_number',
            'tenant',
            'tenant_detail',
            'property_unit',
            'property_unit_detail',
            'renewed_from',
            'renewed_from_number',
            'start_date',
            'end_date',
            'security_deposit',
            'security_deposit_currency',
            'security_deposit_currency_detail',
            'security_deposit_paid',
            'status',
            'status_display',
            'terms_and_conditions',
            'fees',
            'price_change_reason',
            'created_by',
            'created_by_name',
            'terminated_by',
            'terminated_by_name',
            'terminated_at',
            'termination_reason',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'contract_number',
            'end_date',
            'renewed_from',
            'created_by',
            'terminated_by',
            'terminated_at',
            'termination_reason',
            'created_at',
            'updated_at',
        ]

    def validate(self, attrs):
        status_val = attrs.get('status')
        if status_val == ContractStatus.TERMINATED:
            raise serializers.ValidationError({
                "status": "Para revocar un contrato por incumplimiento debes utilizar el endpoint '/revoke/'."
            })

        deposit = attrs.get('security_deposit', getattr(self.instance, 'security_deposit', 0))
        deposit_curr = attrs.get(
            'security_deposit_currency',
            getattr(self.instance, 'security_deposit_currency', None)
        )
        if deposit and deposit > 0 and not deposit_curr:
            raise serializers.ValidationError({
                "security_deposit_currency": "Debes seleccionar la moneda del depósito de garantía."
            })

        return attrs

    def create(self, validated_data):
        fees_data = validated_data.pop('fees', None)
        price_change_reason = validated_data.pop(
            'price_change_reason',
            "Actualización de canon al formalizar contrato"
        )
        company = validated_data.pop('company')
        request = self.context.get('request')
        user = request.user if request and request.user.is_authenticated else None

        try:
            return ContractService.create_or_update_contract_with_prices(
                company=company,
                tenant=validated_data['tenant'],
                property_unit=validated_data['property_unit'],
                start_date=validated_data['start_date'],
                fees_data=fees_data,
                security_deposit=validated_data.get('security_deposit', 0),
                security_deposit_currency=validated_data.get('security_deposit_currency'),
                security_deposit_paid=validated_data.get('security_deposit_paid', False),
                terms_and_conditions=validated_data.get('terms_and_conditions'),
                status=validated_data.get('status', ContractStatus.ACTIVE),
                user=user,
                price_change_reason=price_change_reason,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )

    def update(self, instance, validated_data):
        if instance.status in [ContractStatus.TERMINATED, ContractStatus.EXPIRED]:
            raise serializers.ValidationError(
                "No se puede editar un contrato vencido o revocado. Genera una renovación si corresponde."
            )

        validated_data.pop('fees', None)
        validated_data.pop('price_change_reason', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        try:
            instance.full_clean()
            instance.save()
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )

        return instance


class ContractRenewSerializer(CompanyScopedSerializerMixin, serializers.Serializer):
    """
    Valida los datos de entrada para la acción manual de renovación de contrato.
    """
    start_date = serializers.DateField(
        required=True,
        help_text="Fecha de inicio del nuevo período (ej. 2027-01-01). Finalizará el 31 de diciembre de ese año."
    )
    fees = ContractFeeSerializer(many=True, required=False)
    terms_and_conditions = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class ContractRevokeSerializer(serializers.Serializer):
    """
    Valida el motivo de incumplimiento al revocar un contrato (solo Administradores / Superusuarios).
    """
    reason = serializers.CharField(
        required=True,
        allow_blank=False,
        max_length=1000,
        help_text="Cláusula incumplida o motivo detallado de la revocación."
    )