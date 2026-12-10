from rest_framework import serializers
from apps.core.models import Usuario, Moneda, TasaCambio


class UsuarioSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)
    rol_display = serializers.CharField(source='get_rol_display', read_only=True)

    class Meta:
        model = Usuario
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'rol', 'rol_display', 'telefono', 'is_active', 'es_admin', 'puede_editar', 'password'
        ]
        read_only_fields = ['es_admin', 'puede_editar']

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = super().create(validated_data)
        if password:
            user.set_password(password)
            user.save(update_fields=['password'])
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        user = super().update(instance, validated_data)
        if password:
            user.set_password(password)
            user.save(update_fields=['password'])
        return user


class MonedaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Moneda
        fields = '__all__'


class TasaCambioSerializer(serializers.ModelSerializer):
    moneda_origen_codigo = serializers.CharField(source='moneda_origen.codigo', read_only=True)
    moneda_destino_codigo = serializers.CharField(source='moneda_destino.codigo', read_only=True)
    fuente_display = serializers.CharField(source='get_fuente_display', read_only=True)

    class Meta:
        model = TasaCambio
        fields = [
            'id', 'moneda_origen', 'moneda_origen_codigo',
            'moneda_destino', 'moneda_destino_codigo',
            'tasa', 'fuente', 'fuente_display', 'fecha_vigencia', 'registrado_por'
        ]
        read_only_fields = ['registrado_por']