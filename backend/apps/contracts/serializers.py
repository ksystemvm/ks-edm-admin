from rest_framework import serializers
from apps.contracts.models import Contract
from apps.register.serializers import TenantSerializer
from apps.building.serializers import PropertySerializer


class ContractSerializer(serializers.ModelSerializer):
    """Serializer para la gestión y consulta de Contratos de Arrendamiento."""
    tenant_detail = TenantSerializer(source='tenant', read_only=True)
    property_detail = PropertySerializer(source='property', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    total_monthly_amount = serializers.ReadOnlyField()

    class Meta:
        model = Contract
        fields = [
            'id', 'company', 'tenant', 'tenant_detail', 'properties', 'property_detail',
            'contract_number', 'currency', 'start_date', 'end_date', 'rent_amount',
            'maintenance_fee', 'surveillance_fee', 'security_deposit', 'status',
            'status_display', 'total_monthly_amount', 'terms_and_conditions', 'created_at'
        ]

    def validate(self, attrs):
        """Validación para garantizar fechas congruentes al crear o actualizar contratos."""
        start_date = attrs.get('start_date', getattr(self.instance, 'start_date', None))
        end_date = attrs.get('end_date', getattr(self.instance, 'end_date', None))

        if start_date and end_date and start_date >= end_date:
            raise serializers.ValidationError(
                {"dates_error": "La fecha de inicio debe ser estrictamente anterior a la de finalización."}
            )
        return attrs