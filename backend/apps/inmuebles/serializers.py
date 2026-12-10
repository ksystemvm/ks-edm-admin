from rest_framework import serializers
from apps.inmuebles.models import Edificio, Piso, TipoPropiedad, Propiedad


class EdificioSerializer(serializers.ModelSerializer):
    representante_nombre = serializers.CharField(source='representante_legal.nombre_completo', read_only=True)

    class Meta:
        model = Edificio
        fields = '__all__'


class PisoSerializer(serializers.ModelSerializer):
    edificio_nombre = serializers.CharField(source='edificio.nombre', read_only=True)

    class Meta:
        model = Piso
        fields = '__all__'


class TipoPropiedadSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoPropiedad
        fields = '__all__'


class PropiedadSerializer(serializers.ModelSerializer):
    edificio_nombre = serializers.CharField(source='edificio.nombre', read_only=True)
    piso_nivel = serializers.CharField(source='piso.numero_nivel', read_only=True)
    tipo_nombre = serializers.CharField(source='tipo.nombre', read_only=True)
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)

    class Meta:
        model = Propiedad
        fields = '__all__'