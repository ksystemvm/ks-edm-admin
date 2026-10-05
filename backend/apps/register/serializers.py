from rest_framework import serializers
from apps.register.models import Person, Tenant, Provider


class PersonSerializer(serializers.ModelSerializer):
    """Serializer para el registro centralizado de Personas."""
    person_type_display = serializers.CharField(source='get_person_type_display', read_only=True)

    class Meta:
        model = Person
        fields = [
            'id', 'company', 'first_name', 'last_name', 'personal_id',
            'phone', 'email', 'person_type', 'person_type_display', 'address'
        ]


class TenantSerializer(serializers.ModelSerializer):
    """Serializer para Arrendatarios / Inquilinos."""
    legal_representative_detail = PersonSerializer(source='legal_representative', read_only=True)

    class Meta:
        model = Tenant
        fields = [
            'id', 'company', 'legal_representative', 'legal_representative_detail',
            'business_name', 'tax_id', 'fiscal_address', 'phone', 'email', 'is_corporate'
        ]


class ProviderSerializer(serializers.ModelSerializer):
    """Serializer para empresas proveedoras de servicios."""
    contact_person_detail = PersonSerializer(source='contact_person', read_only=True)

    class Meta:
        model = Provider
        fields = [
            'id', 'company', 'contact_person', 'contact_person_detail',
            'name', 'tax_id', 'service_type', 'phone'
        ]

# from rest_framework import serializers
# from .models import (
#     Person,
#     Provider,
#     Tenant,
# )

# class PersonSerializer(serializers.ModelSerializer):
#     full_name = serializers.ReadOnlyField()
#     person_label = serializers.ReadOnlyField()
#     person_doc_id = serializers.ReadOnlyField()

#     class Meta:
#         model = Person
#         fields = [
#             "id",
#             "company",
#             "type",
#             "doc_type",
#             "personal_id",
#             "first_name",
#             "last_name",
#             "email",
#             "phone",
#             "is_active",
#             "address",
#             "created_at",
#             "updated_at",
#             "full_name",
#             "person_label",
#             "person_doc_id",
#         ]
#         read_only_fields = ["company", "created_at", "updated_at"]


# class ProviderSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Provider
#         fields = [
#             "id",
#             "company",
#             "name",
#             "tax_id",
#             "address",
#             "email",
#             "phone",
#             "created_at",
#             "updated_at",
#         ]
#         read_only_fields = ["company", "created_at", "updated_at"]


# class TenantSerializer(serializers.ModelSerializer):


#     class Meta:
#         model = Tenant
#         fields = [
#             "id",
#             "person",
#             "name",
#             "tax_id",
#             "notes",
#             "is_active",
#             "created_at",
#             "updated_at",
#         ]
#         read_only_fields = ["person", "created_at", "updated_at"]