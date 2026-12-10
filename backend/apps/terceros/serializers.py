from rest_framework import serializers
from apps.terceros.models import Contacto, Cliente, CategoriaBeneficiario, Beneficiario


class ContactoSerializer(serializers.ModelSerializer):
    documento_completo = serializers.CharField(read_only=True)
    nombre_completo = serializers.CharField(read_only=True)

    class Meta:
        model = Contacto
        fields = '__all__'


class ClienteSerializer(serializers.ModelSerializer):
    contacto_nombre = serializers.CharField(source='contacto_principal.nombre_completo', read_only=True)
    contacto_documento = serializers.CharField(source='contacto_principal.documento_completo', read_only=True)

    class Meta:
        model = Cliente
        fields = '__all__'


class CategoriaBeneficiarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategoriaBeneficiario
        fields = '__all__'


class BeneficiarioSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source='categoria.nombre', read_only=True)
    contacto_nombre = serializers.CharField(source='contacto.nombre_completo', read_only=True, default=None)

    class Meta:
        model = Beneficiario
        fields = '__all__'