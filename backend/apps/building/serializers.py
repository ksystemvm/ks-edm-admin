from rest_framework import serializers
from apps.building.models import Building, Floor, Property, Price


class PriceSerializer(serializers.ModelSerializer):
    """Serializer para la estructura de precios asignada a un local."""
    total_monthly_fee = serializers.ReadOnlyField()

    class Meta:
        model = Price
        fields = [
            'id', 'properties', 'currency', 'rent_amount',
            'maintenance_fee', 'surveillance_fee',
            'late_fee_percentage', 'total_monthly_fee', 'updated_at'
        ]


class PropertySerializer(serializers.ModelSerializer):
    """Serializer para la unidad/local individual de alquiler."""
    price_structure = PriceSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    property_type_display = serializers.CharField(source='get_property_type_display', read_only=True)

    class Meta:
        model = Property
        fields = [
            'id', 'floor', 'code', 'property_type', 'property_type_display',
            'area_sqm', 'status', 'status_display', 'description', 'price_structure'
        ]


class FloorSerializer(serializers.ModelSerializer):
    """Serializer para Pisos/Niveles incluyendo sus locales asociados."""
    properties = PropertySerializer(many=True, read_only=True)

    class Meta:
        model = Floor
        fields = ['id', 'building', 'number', 'name', 'properties']


class BuildingSerializer(serializers.ModelSerializer):
    """Serializer para el Edificio o Centro Comercial."""
    floors = FloorSerializer(many=True, read_only=True)

    class Meta:
        model = Building
        fields = [
            'id', 'company', 'name', 'code', 'address',
            'total_floors', 'description', 'is_active', 'floors', 'created_at'
        ]


# from rest_framework import serializers
# from apps.register.serializers import PersonSerializer
# from apps.companies.serializers import CurrencySerializer
# from apps.building.models import (
#     Building, Floor, Property, Price
# )
# from apps.register.models import Person
# from apps.companies.models import Currency


# class BuildingSerializer(serializers.ModelSerializer):
#     owner_details = PersonSerializer(source='person', read_only=True)
#     owner = serializers.PrimaryKeyRelatedField(queryset=Person.objects.all())

#     currency_details = CurrencySerializer(source='currency', read_only=True)
#     currency = serializers.PrimaryKeyRelatedField(queryset=Currency.objects.all())

#     class Meta:
#         model = Building
#         fields = [
#             "id",
#             "company",
#             "owner",
#             "owner_details",
#             "name",
#             "tax_id",
#             "address",
#             "currency",
#             "currency_details",
#             "is_active",
#             "created_at",
#             "updated_at",
#         ]
#         read_only_fields = ["company", "created_at", "updated_at"]


# class FloorSerializer(serializers.ModelSerializer):
#     building_details = BuildingSerializer(source='building', read_only=True)
#     building = serializers.PrimaryKeyRelatedField(queryset=Building.objects.all())

#     class Meta:
#         model = Floor
#         fields = [
#             "id",
#             "building",
#             "building_details",
#             "name",
#             "code",
#             "number",
#         ]
#         read_only_fields = ["building"]


# class PropertySerializer(serializers.ModelSerializer):
#     is_occupied = serializers.ReadOnlyField()
#     label = serializers.ReadOnlyField()

#     building_details = BuildingSerializer(source='building', read_only=True)
#     building = serializers.PrimaryKeyRelatedField(queryset=Building.objects.all())

#     floor_details = FloorSerializer(source='floor', read_only=True)
#     floor = serializers.PrimaryKeyRelatedField(queryset=Floor.objects.all())

#     class Meta:
#         model = Property
#         fields = [
#             "id",
#             "building",
#             "building_details",
#             "floor",
#             "floor_details",
#             "type",
#             "name",
#             "number",
#             "status",
#         ]


# class PriceSerializer(serializers.ModelSerializer):
#     property_details = PropertySerializer(source='property', read_only=True)
#     property = serializers.PrimaryKeyRelatedField(queryset=Property.objects.all())

#     class Meta:
#         model = Price
#         fields = [
#             "id",
#             "property",
#             "property_details",
#             "type",
#             "price",
#             "created_at",
#             "updated_at",
#         ]


# # class PricesSerializer(serializers.ModelSerializer):
