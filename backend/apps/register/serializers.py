from rest_framework import serializers
from .models import (
    Person,
    Provider,
    Tenant,
)

class PersonSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    person_label = serializers.ReadOnlyField()
    person_doc_id = serializers.ReadOnlyField()

    class Meta:
        model = Person
        fields = [
            "id",
            "company",
            "type",
            "doc_type",
            "personal_id",
            "first_name",
            "last_name",
            "email",
            "phone",
            "is_active",
            "address",
            "created_at",
            "updated_at",
            "full_name",
            "person_label",
            "person_doc_id",
        ]
        read_only_fields = ["company", "created_at", "updated_at"]


class ProviderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Provider
        fields = [
            "id",
            "company",
            "name",
            "tax_id",
            "address",
            "email",
            "phone",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["company", "created_at", "updated_at"]


class TenantSerializer(serializers.ModelSerializer):


    class Meta:
        model = Tenant
        fields = [
            "id",
            "person",
            "name",
            "tax_id",
            "notes",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["person", "created_at", "updated_at"]