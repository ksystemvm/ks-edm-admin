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
        fields = ['id', 'period', 'prices', 'pending', 'created_at']
        read_only_fields = ['created_at', 'updated_at']

class RentalSerializer(serializers.ModelSerializer):
    # READ-ONLY: Mostramos el detalle completo de Tenant y Property usando los serializers de 'register'
    tenant = TenantSerializer(read_only=True)
    property = PropertySerializer(read_only=True)

    # WRITE-ONLY: Permite al frontend enviar solo los IDs para la creación/actualización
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
        fields = [
            'id', 'tenant', 'tenant_id', 'property', 'property_id',
            'date_entry', 'date_discharge', 'rental_details',
            'created_at', 'updated_at'
        ]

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
            'id', 'rental', 'rental_id', 'serie', 'number', 'category', 'category_id',
            'operation_datetime', 'amount', 'currency', 'currency_id', 'paid',
            'created_at', 'updated_at'
        ]




