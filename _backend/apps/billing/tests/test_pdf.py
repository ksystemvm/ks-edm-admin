import pytest
from django.urls import reverse
from rest_framework import status
from apps.billing.utils import render_to_pdf


@pytest.mark.django_db
class TestInvoicePDFGeneration:
    """Pruebas unitarias para la conversión de facturas a PDF y descarga REST."""

    def test_render_to_pdf_utility(self, setup_invoice):
        """Verifica que el utilitario genere un arreglo de bytes válido en PDF."""
        invoice = setup_invoice
        pdf_bytes = render_to_pdf('billing/invoice_pdf.html', {'invoice': invoice})

        assert pdf_bytes is not None
        assert isinstance(pdf_bytes, bytes)
        assert pdf_bytes.startswith(b'%PDF')  # Encabezado estándar de archivos PDF

    def test_download_pdf_endpoint(self, authenticated_client, setup_invoice):
        """Verifica la respuesta HTTP del endpoint de descarga del PDF."""
        invoice = setup_invoice
        url = f"/api/v1/invoices/{invoice.id}/download-pdf/"
        
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert response['Content-Type'] == 'application/pdf'
        assert f"Factura_{invoice.invoice_number}.pdf" in response['Content-Disposition']