from rest_framework import serializers
from .models import (
    Country, State, Person, Tenant, Floor, Property, Price, Currency, Exchange, Building
)

class CountrySerializer(serializers.ModelSerializer):
    country_label = serializers.ReadOnlyField()

    class Meta:
        model = Country
        fields = ["id", "country_name", "country_code", "country_label"]
        extra_kwargs = {
            'country_name': {
                'validators': [],
                'error_messages': {
                    'unique': 'Ya existe un país registrado con este nombre.',
                    'required': 'Por favor, ingresar el nombre del país...',
                    'null': 'Este campo no puede quedar vacío.',
                }
            },
            'country_code': {
                'validators': [],
                'error_messages': {
                    'unique': 'Ya existe un país registrado con este código.',
                    'required': 'Por favor, ingresar el código del país...',
                    'null': 'Este campo no puede quedar vacío.',
                }
            }
        }

class StateSerializer(serializers.ModelSerializer):
    state_label = serializers.ReadOnlyField()
    country_label = serializers.ReadOnlyField()
    country_details = CountrySerializer(source='country', read_only=True)
    country = serializers.PrimaryKeyRelatedField(queryset=Country.objects.all())

    class Meta:
        model = State
        fields = ['id', 'state_name', 'country', 'state_label', 'country_details', 'country_label']

class PersonSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    person_label = serializers.ReadOnlyField()
    person_doc_id = serializers.ReadOnlyField()
    country_details = CountrySerializer(source='country', read_only=True)
    state_details = StateSerializer(source="state", read_only=True)

    country = serializers.PrimaryKeyRelatedField(queryset=Country.objects.all(), write_only=True)
    state = serializers.PrimaryKeyRelatedField(queryset=State.objects.all(), write_only=True)

    class Meta:
        model = Person
        fields = [
            'id', 'type', 'doc_type', 'personal_id', 'first_name', 'last_name',
            'person_label', 'full_name', 'person_doc_id', 'email', 'phone', 'is_active', 
            'address', 'country', 'country_details', 'state', 'state_details', 
            'city', 'birth_date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

class TenantSerializer(serializers.ModelSerializer):
    person_details = PersonSerializer(source="person", read_only=True)
    person = serializers.PrimaryKeyRelatedField(queryset=Person.objects.all())
 
    class Meta:
        model = Tenant
        fields = [
            'id', 'is_active', 'person', 'person_details', 
            'company_name', 'company_id', 'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

class CurrencySerializer(serializers.ModelSerializer):
    class Meta:
        model = Currency
        fields = '__all__'

class ExchangeSerializer(serializers.ModelSerializer):
    currency_details = CurrencySerializer(source='currency', read_only=True)
    currency = serializers.PrimaryKeyRelatedField(queryset=Currency.objects.all())

    class Meta:
        model = Exchange
        fields = ['id', 'currency', 'currency_details', 'date', 'rate']

class BuildingSerializer(serializers.ModelSerializer):
    owner_details = PersonSerializer(source="owner", read_only=True)
    owner = serializers.PrimaryKeyRelatedField(queryset=Person.objects.filter(type='OWNER').all())

    currency_details = CurrencySerializer(source="currency", read_only=True)
    currency = serializers.PrimaryKeyRelatedField(queryset=Currency.objects.all())

    class Meta:
        model = Building
        fields = [
            'id', 'is_active', 'is_default', 'building_name', 'building_rif', 'building_address',
            'owner', 'owner_details', 'currency', 'currency_details', 
            'created_at', 'updated_at',
        ]

class FloorSerializer(serializers.ModelSerializer):
    building_details = BuildingSerializer(source="building", read_only=True)
    building = serializers.PrimaryKeyRelatedField(queryset=Building.objects.all())

    class Meta:
        model = Floor
        fields = [
            'id', 'floor_name', 'floor_code', 'floor_number',
            'building', 'building_details',
        ]

class PriceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Price
        fields = ['id', 'type', 'price', 'updated_at']

class PropertySerializer(serializers.ModelSerializer):
    is_occupied = serializers.ReadOnlyField()
    property_label = serializers.ReadOnlyField()
    floor_details = FloorSerializer(source="floor", read_only=True)
    floor = serializers.PrimaryKeyRelatedField(queryset=Floor.objects.all())
    building_details = BuildingSerializer(source="building", read_only=True)
    building = serializers.PrimaryKeyRelatedField(queryset=Building.objects.all())

    prices = PriceSerializer(many=True, read_only=True)

    class Meta:
        model = Property
        fields = [
            'id', 'building', 'property_type', 'property_number', 
            'property_state', 'floor', 'floor_details', 'prices', 
            'is_occupied', 'property_label', 'building_details',
        ]

