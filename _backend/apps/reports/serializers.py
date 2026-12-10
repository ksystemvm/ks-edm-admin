from rest_framework import serializers
from config.mixins import CompanyScopedSerializerMixin
from apps.reports.models import DocumentPrintLog


class DocumentPrintLogSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    document_type_display = serializers.CharField(source='get_document_type_display', read_only=True)
    printed_by_username = serializers.CharField(source='printed_by.username', read_only=True)

    class Meta:
        model = DocumentPrintLog
        fields = [
            'id',
            'document_type',
            'document_type_display',
            'document_number',
            'object_id',
            'printed_by',
            'printed_by_username',
            'printed_at',
        ]
        read_only_fields = fields