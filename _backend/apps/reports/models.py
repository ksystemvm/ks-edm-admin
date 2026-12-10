from django.conf import settings
from django.db import models
from config.models import CompanyScopedModel


class PrintedDocumentType(models.TextChoices):
    PAYMENT_ORDER = 'PAYMENT_ORDER', 'Orden de Pago (OP)'
    INVOICE = 'INVOICE', 'Factura (INV)'
    EXPENSE_PAYMENT = 'EXPENSE_PAYMENT', 'Comprobante de Egreso (CE)'
    TENANT_STATEMENT = 'TENANT_STATEMENT', 'Estado de Cuenta de Inquilino'


class DocumentPrintLog(CompanyScopedModel):
    """
    Registro de auditoría de emisiones y reimpresiones de comprobantes PDF.
    """
    document_type = models.CharField(
        max_length=30,
        choices=PrintedDocumentType.choices,
        verbose_name="Tipo de Documento"
    )
    document_number = models.CharField(
        max_length=50,
        verbose_name="Número / Referencia de Documento"
    )
    object_id = models.PositiveIntegerField(
        verbose_name="ID del Registro Origen"
    )
    printed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='printed_documents',
        verbose_name="Generado por"
    )
    printed_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Fecha y Hora de Generación"
    )

    class Meta:
        db_table = "report_document_print_logs"
        verbose_name = "Registro de Impresión"
        verbose_name_plural = "Registros de Impresión"
        ordering = ['-printed_at']
        indexes = [
            models.Index(fields=['company', 'document_type', 'document_number']),
            models.Index(fields=['company', 'printed_at']),
        ]

    def __str__(self):
        return f"{self.get_document_type_display()} - {self.document_number} ({self.printed_at:%Y-%m-%d %H:%M})"