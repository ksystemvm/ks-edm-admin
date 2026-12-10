from django.contrib import admin
from apps.billing.admin import CompanyScopedAdminMixin
from apps.reports.models import DocumentPrintLog


@admin.register(DocumentPrintLog)
class DocumentPrintLogAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = ('document_type', 'document_number', 'printed_by', 'printed_at', 'company')
    list_filter = ('document_type', 'printed_at', 'company')
    search_fields = ('document_number', 'printed_by__username')
    readonly_fields = ('document_type', 'document_number', 'object_id', 'printed_by', 'printed_at', 'company')

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False