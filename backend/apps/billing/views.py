from django.http import HttpResponse
from core.mixins import CompanyScopedViewSet
from drf_spectacular.utils import extend_schema, OpenApiResponse
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.authentication.permissions import IsSameCompanyObject, IsSupervisorOrAdmin, IsSellerOrReadOnly
from apps.billing.models import Invoice, InvoiceDetail, Payment
from apps.billing.serializers import InvoiceSerializer, InvoiceDetailSerializer, PaymentSerializer
from apps.billing.filters import InvoiceFilter, PaymentFilter
from apps.billing.services import BillingService
from apps.billing.utils import render_to_pdf


# class InvoiceViewSet(CompanyScopedViewSet):
#     """ViewSet para la gestión de facturas con filtrado por morosidad y rangos de fechas."""
#     queryset = Invoice.objects.select_related('contract', 'company', 'currency').prefetch_related('details', 'payments').all()
#     serializer_class = InvoiceSerializer
#     filterset_class = InvoiceFilter
#     search_fields = ['invoice_number', 'contract__contract_number', 'contract__tenant__business_name']
#     ordering_fields = ['issue_date', 'due_date', 'total_amount', 'balance_due']
#     ordering = ['-issue_date']

class InvoiceViewSet(CompanyScopedViewSet):
    """ViewSet para la gestión de cuentas por cobrar y facturación."""
    queryset = Invoice.objects.select_related(
        'contract__tenant', 'contract__properties__floor__building', 'company', 'currency'
    ).prefetch_related('details', 'payments').all()
    serializer_class = InvoiceSerializer
    filterset_fields = ['company', 'contract', 'status', 'invoice_number']
    ordering_fields = ['issue_date', 'due_date', 'total_amount', 'balance_due']
    ordering = ['-issue_date']

    @action(detail=True, methods=['get'], url_path='download-pdf')
    def download_pdf(self, request, pk=None):
        """
        Endpoint que genera y descarga en vivo la factura en formato PDF.
        Ruta: GET /api/v1/invoices/{id}/download-pdf/
        """
        invoice = self.get_object()
        pdf_bytes = render_to_pdf('billing/invoice_pdf.html', {'invoice': invoice})

        if pdf_bytes:
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            filename = f"Factura_{invoice.invoice_number}.pdf"
            response['Content-Disposition'] = f'inline; filename="{filename}"'
            return response

        return Response(
            {"error": "No se pudo generar el archivo PDF de la factura."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


class InvoiceDetailViewSet(CompanyScopedViewSet):
    """ViewSet para manipular ítems individuales dentro de una factura."""
    queryset = InvoiceDetail.objects.select_related('invoice').all()
    serializer_class = InvoiceDetailSerializer
    permission_classes = [permissions.IsAuthenticated]


class PaymentViewSet(CompanyScopedViewSet):
    """ViewSet para registro de pagos con acción personalizada para verificación administrativa."""
    queryset = Payment.objects.select_related('invoice', 'currency', 'exchange_rate').all()
    serializer_class = PaymentSerializer
    filterset_class = PaymentFilter
    search_fields = ['reference_number', 'invoice__invoice_number']
    ordering_fields = ['payment_date', 'amount_paid']
    ordering = ['-payment_date']

    def get_permissions(self):
        # La verificación de pagos requiere rol de Supervisor o Administrador
        if self.action == 'verify_payment':
            return [permissions.IsAuthenticated(), IsSameCompanyObject(), IsSupervisorOrAdmin()]
        elif self.action in ['create', 'update', 'partial_update']:
            return [permissions.IsAuthenticated(), IsSameCompanyObject(), IsSellerOrReadOnly()]
        return [permissions.IsAuthenticated(), IsSameCompanyObject()]

    @extend_schema(
        summary="Verificar y aprobar un pago de alquiler",
        description="Marca un pago como verificado por administración y descuenta automáticamente el monto del saldo pendiente de la factura.",
        responses={
            200: OpenApiResponse(description="Pago verificado exitosamente y abonado al saldo."),
            400: OpenApiResponse(description="El pago ya fue verificado previamente o es inválido."),
            403: OpenApiResponse(description="No tiene permisos para verificar pagos.")
        }
    )
    @action(detail=True, methods=['post'], url_path='verify-payment')
    def verify_payment(self, request, pk=None):
        """Endpoint personalizado para verificar un pago y actualizar el saldo acumulado."""
        payment = self.get_object()
        
        if payment.is_verified:
            return Response(
                {"message": "Este pago ya ha sido verificado con anterioridad."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        payment.is_verified = True
        payment.save()

        # Ejecutamos el servicio contable para recalcular saldo en la factura
        BillingService.apply_payment_to_invoice(payment)

        return Response(
            {"message": "Pago verificado exitosamente y abonado al saldo de la factura."}, 
            status=status.HTTP_200_OK
        )


