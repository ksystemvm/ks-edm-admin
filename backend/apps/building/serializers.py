from rest_framework import serializers

from config.mixins import CompanyScopedSerializerMixin
from apps.register.serializers import PersonSerializer
from apps.companies.serializers import CurrencySerializer
from apps.building.models import (
    Building, 
    Floor, 
    Property, 
    Price, 
    PriceHistory
)


class PriceSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    concept_display = serializers.CharField(source='get_concept_display', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)

    class Meta:
        model = Price
        fields = [
            'id',
            'property',
            'concept',
            'concept_display',
            'currency',
            'currency_detail',
            'amount',
            'is_percentage',
            'description',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PropertySummarySerializer(serializers.ModelSerializer):
    """Resumen compacto de propiedad para vistas anidadas."""
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Property
        fields = ['id', 'code', 'number', 'name', 'type', 'type_display', 'status', 'status_display', 'area_sqm']


class PropertySerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """
    Serializador detallado de unidades inmobiliarias (locales, oficinas, depósitos).
    """
    prices = PriceSerializer(many=True, read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    building_name = serializers.CharField(source='floor.building.name', read_only=True)
    floor_code = serializers.CharField(source='floor.code', read_only=True)
    is_occupied = serializers.BooleanField(read_only=True)
    label = serializers.CharField(read_only=True)

    class Meta:
        model = Property
        fields = [
            'id',
            'floor',
            'building_name',
            'floor_code',
            'type',
            'type_display',
            'code',
            'number',
            'name',
            'area_sqm',
            'status',
            'status_display',
            'is_occupied',
            'bathroom',
            'description',
            'label',
            'prices',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class FloorSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """
    Serializador de pisos y niveles. Controla que no se exceda el total de pisos del edificio.
    """
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    building_name = serializers.CharField(source='building.name', read_only=True)
    properties_count = serializers.IntegerField(source='properties.count', read_only=True)
    properties = PropertySummarySerializer(many=True, read_only=True)

    class Meta:
        model = Floor
        fields = [
            'id',
            'building',
            'building_name',
            'type',
            'type_display',
            'number',
            'code',
            'order',
            'properties_count',
            'properties',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, attrs):
        """
        Valida que el edificio no exceda el límite definido en 'total_floors'.
        """
        building = attrs.get('building') or getattr(self.instance, 'building', None)

        if building:
            is_new = self.instance is None
            building_changed = self.instance and self.instance.building_id != building.id

            if is_new or building_changed:
                current_floors_count = building.floors.count()
                if current_floors_count >= building.total_floors:
                    raise serializers.ValidationError({
                        "building": (
                            f"El edificio '{building.name}' alcanzó su límite máximo de "
                            f"{building.total_floors} niveles configurados."
                        )
                    })

        return attrs


class BuildingSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """
    Serializador del Edificio o Centro Comercial.
    """
    owner_detail = PersonSerializer(source='owner', read_only=True)
    current_floors_count = serializers.IntegerField(source='floors.count', read_only=True)
    floors = FloorSerializer(many=True, read_only=True)

    class Meta:
        model = Building
        fields = [
            'id',
            'owner',
            'owner_detail',
            'name',
            'code',
            'address',
            'total_floors',
            'current_floors_count',
            'description',
            'floors',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_total_floors(self, value):
        """
        Impide reducir 'total_floors' por debajo de los pisos ya registrados.
        """
        if value < 1:
            raise serializers.ValidationError("El edificio debe tener al menos 1 piso/nivel.")

        if self.instance:
            existing_floors = self.instance.floors.count()
            if value < existing_floors:
                raise serializers.ValidationError(
                    f"No puedes reducir el total de pisos a {value} porque el edificio "
                    f"ya tiene {existing_floors} niveles registrados."
                )
        return value


class PriceHistorySerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    concept_display = serializers.CharField(source='get_concept_display', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    changed_by_name = serializers.CharField(source='changed_by.get_full_name', read_only=True)

    class Meta:
        model = PriceHistory
        fields = [
            'id',
            'property',
            'concept',
            'concept_display',
            'currency',
            'currency_code',
            'old_amount',
            'new_amount',
            'valid_from',
            'valid_until',
            'changed_by',
            'changed_by_name',
            'change_reason',
            'created_at',
        ]
        read_only_fields = fields