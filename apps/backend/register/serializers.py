from rest_framework import serializers
from register.models import (
    Country, State, Person, Tenant, Floor, Property, Price, Currency, Building
)

class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = "__all__"

class StateSerializer(serializers.ModelSerializer):
    country = CountrySerializer(read_only=True)
    country_id = serializers.PrimaryKeyRelatedField(
        queryset=Country.objects.all(), source='country', write_only=True
    )

    class Meta:
        model = State
        fields = ['id', 'name', 'country', 'country_id']

class FloorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Floor
        fields = '__all__'

class CurrencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Currency
        fields = '__all__'

class PersonSerializer(serializers.ModelSerializer):
    # Nested Serializer para State: muestra el nombre del estado en la respuesta
    state = StateSerializer(read_only=True)
    # Campo para la escritura (aceptar el ID en el POST/PUT)
    state_id = serializers.PrimaryKeyRelatedField(
        queryset=State.objects.all(), source='state', write_only=True
    )
    # Campo calculado para mostrar el nombre completo
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Person
        fields = [
            'id', 'is_active', 'type', 'first_name', 'last_name', 'full_name',
            'personal_id', 'address', 'city', 'state', 'state_id', 'phone',
            'birth_date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['full_name', 'created_at', 'updated_at']

    def get_full_name(self, obj):
        # Método para combinar nombre y apellido
        return f"{obj.first_name} {obj.last_name or ''}".strip()

class TenantSerializer(serializers.ModelSerializer):
    # Muestra el detalle de la persona (cliente) relacionada
    customer = PersonSerializer(read_only=True)
    # Permite escribir el ID de la persona, limitada a tipo 'CUSTOMER' (como en el modelo)
    customer_id = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.filter(type='CUSTOMER'), source='customer', write_only=True
    )

    class Meta:
        model = Tenant
        fields = ['id', 'is_active', 'company_name', 'company_id', 'customer', 'customer_id', 'created_at', 'updated_at']


class PriceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Price
        # Solo incluye los campos que son parte del precio (generalmente usado como nested read-only)
        fields = ['id', 'type', 'price', 'created_at']


class PropertySerializer(serializers.ModelSerializer):
    # Muestra los detalles del piso (Floor)
    floor = FloorSerializer(read_only=True)
    floor_id = serializers.PrimaryKeyRelatedField(
        queryset=Floor.objects.all(), source='floor', write_only=True
    )
    # Incluye todos los precios asociados a esta propiedad (como lista anidada)
    property_price = PriceSerializer(many=True, read_only=True)

    class Meta:
        model = Property
        fields = ['id', 'type', 'number', 'floor', 'floor_id', 'property_price']
        # 'property_price' es el related_name que definiste en el modelo Price.

class BuildingSerializer(serializers.ModelSerializer):
    # owner y currency deben mostrar sus detalles, no solo el ID
    owner = PersonSerializer(read_only=True)
    owner_id = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.filter(type='OWNER'), source='owner', write_only=True
    )
    currency = CurrencySerializer(read_only=True)
    currency_id = serializers.PrimaryKeyRelatedField(
        queryset=Currency.objects.all(), source='currency', write_only=True
    )

    class Meta:
        model = Building
        fields = [
            'id', 'is_active', 'is_default', 'name', 'owner', 'owner_id',
            'address', 'currency', 'currency_id', 'created_at', 'updated_at'
        ]