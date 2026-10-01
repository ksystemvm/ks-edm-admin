from rest_framework import serializers
from .models import Rental, CategoryOperations, RentalDetail, Operations
# Importamos los Serializers de la app 'register' para las relaciones
from register.serializers import TenantSerializer, PropertySerializer, CurrencySerializer, Tenant, Property, Currency

class CategoryOperationsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategoryOperations
        fields = '__all__'

class RentalDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = RentalDetail
        fields = ['id', 'period', 'amount', 'pending', 'created_at']

class RentalSerializer(serializers.ModelSerializer):
    tenant = TenantSerializer(read_only=True)
    property = PropertySerializer(read_only=True)
    tenant_id = serializers.PrimaryKeyRelatedField(
        queryset=Tenant.objects.all(), source='tenant', write_only=True
    )
    property_id = serializers.PrimaryKeyRelatedField(
        queryset=Property.objects.all(), source='property', write_only=True
    )

    # Mostramos los detalles de los períodos asociados (rental_details)
    rental_details = RentalDetailSerializer(many=True, read_only=True)

    class Meta:
        model = Rental
        fields = '__all__'

class OperationsSerializer(serializers.ModelSerializer):
    # READ-ONLY: Muestra detalles de las relaciones
    rental = RentalSerializer(read_only=True) # Podrías simplificar este si RentalSerializer es muy grande
    category = CategoryOperationsSerializer(read_only=True)
    currency = CurrencySerializer(read_only=True)

    # WRITE-ONLY: Acepta los IDs para la creación/actualización
    rental_id = serializers.PrimaryKeyRelatedField(
        queryset=Rental.objects.all(), source='rental', write_only=True
    )
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=CategoryOperations.objects.all(), source='category', write_only=True
    )
    currency_id = serializers.PrimaryKeyRelatedField(
        queryset=Currency.objects.all(), source='currency', write_only=True
    )

    class Meta:
        model = Operations
        fields = [
            'id', 'rental', 'rental_id', 'target_period', 'serie', 'number', 'category', 'category_id',
            'operation_datetime', 'amount', 'currency', 'currency_id', 'created_at', 'updated_at'
        ]

    def validate(self, data):
        rental = data.get('rental')
        category = data.get('category')

        if category.operation_type == "INCOME":
            op_datetime = data.get('operation_datetime')
            target_period = data.get('target_period')

            period = target_period if target_period else op_datetime.strftime('%Y-%m')

            exists = RentalDetail.objects.filter(rental=rental, period=period).exists()
            if not exists:
                raise serializers.ValidationError(
                    f"No existe una deuda registrada para el periodo {period}. Debes generar el cobro mensual primero."
                )
            
            if not target_period:
                data['target_period'] = period

        return data




