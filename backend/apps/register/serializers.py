from decimal import Decimal
from django.db import transaction
from rest_framework import serializers

from core.mixins import CompanyScopedSerializerMixin
from apps.register.models import Person, Tenant, Provider


class PersonSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """Serializer para el registro centralizado de Personas."""
    person_type_display = serializers.CharField(source='get_person_type_display', read_only=True)

    class Meta:
        model = Person
        fields = [
            'id', 
            'first_name', 
            'last_name', 
            'personal_id',
            'phone', 
            'email', 
            'person_type', 
            'person_type_display', 
            'address',
            'created_at', 
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class TenantSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """Serializer para Arrendatarios / Inquilinos."""
    legal_representative_detail = PersonSerializer(source='legal_representative', read_only=True)

    class Meta:
        model = Tenant
        fields = [
            'id', 
            'legal_representative', 
            'legal_representative_detail',
            'business_name', 
            'tax_id', 
            'phone', 
            'email', 
            'is_corporate',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'legal_representative_detail', 'created_at', 'updated_at']


class ProviderSerializer(serializers.ModelSerializer):
    """Serializer para empresas proveedoras de servicios."""
    contact_person_detail = PersonSerializer(source='contact_person', read_only=True)

    class Meta:
        model = Provider
        fields = [
            'id', 
            'contact_person', 
            'contact_person_detail',
            'name', 
            'tax_id', 
            'type', 
            'phone',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['id', 'contact_person_detail', 'created_at', 'updated_at']

