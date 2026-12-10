from datetime import date
from django.http import HttpResponse
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError as DRFValidationError
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyStaffOrReadOnly, IsCompanySupervisorOrAdmin
from apps.register.models import Tenant
from apps.billing.models import Invoice, PaymentOrder
from apps.expenses.models import ExpensePayment
from apps.reports.models import DocumentPrintLog
from apps.reports.serializers import DocumentPrintLogSerializer
from apps.reports.services.analytics_service import FinancialAnalyticsService
from apps.reports.services.pdf_service import PDFReceiptService


def _build_pdf_response(pdf_bytes: bytes, filename: str, download: bool = False) -> HttpResponse:
    disposition = 'attachment' if download else 'inline'
    response = HttpResponse(pdf_bytes, content_type='application/pdf')
    response['Content-Disposition'] = f'{disposition}; filename="{filename}"'
    return response


class ReportViewSet(CompanyScopedViewSetMixin, viewsets.GenericViewSet):
    """
    Endpoints de Comprobantes PDF y Reportes Analíticos Financieros:
    - GET /api/reports/documents/payment-order/{id}/pdf/      -> Recibo OP-AAAA/MM/0001
    - GET /api/reports/documents/invoice/{id}/pdf/            -> Factura INV-AAAA/MM/0001
    - GET /api/reports/documents/expense-payment/{id}/pdf/    -> Comprobante Egreso CE-AAAA/MM/0001
    - GET /api/reports/documents/tenant-statement/{id}/pdf/   -> Estado de Cuenta Inquilino
    - GET /api/reports/documents/dashboard-kpis/              -> KPIs de ocupación, cobranza y flujo
    - GET /api/reports/documents/receivables-aging/           -> Cartera vencida por antigüedad
    - GET /api/reports/documents/income-statement/            -> Estado de resultados operativo
    """
    permission_classes = [IsCompanyStaffOrReadOnly]

    @action(detail=False, methods=['get'], url_path=r'payment-order/(?P<pk>\d+)/pdf')
    def payment_order_pdf(self, request, pk=None):
        order = (
            PaymentOrder.objects.select_related('company', 'tenant', 'tenant__legal_representative', 'currency', 'invoice')
            .filter(company=self.get_company(), pk=pk)
            .first()
        )
        if not order:
            raise NotFound("Orden de pago no encontrada en la empresa activa.")

        pdf_bytes, filename = PDFReceiptService.generate_payment_order_pdf(
            payment_order=order, user=request.user
        )
        download = request.query_params.get('download') in ['1', 'true', 'True']
        return _build_pdf_response(pdf_bytes, filename, download=download)

    @action(detail=False, methods=['get'], url_path=r'invoice/(?P<pk>\d+)/pdf')
    def invoice_pdf(self, request, pk=None):
        invoice = (
            Invoice.objects.select_related('company', 'tenant', 'currency')
            .filter(company=self.get_company(), pk=pk)
            .first()
        )
        if not invoice:
            raise NotFound("Factura no encontrada en la empresa activa.")

        pdf_bytes, filename = PDFReceiptService.generate_invoice_pdf(
            invoice=invoice, user=request.user
        )
        download = request.query_params.get('download') in ['1', 'true', 'True']
        return _build_pdf_response(pdf_bytes, filename, download=download)

    @action(detail=False, methods=['get'], url_path=r'expense-payment/(?P<pk>\d+)/pdf')
    def expense_payment_pdf(self, request, pk=None):
        expense_payment = (
            ExpensePayment.objects.select_related('company', 'provider', 'provider__category', 'currency')
            .filter(company=self.get_company(), pk=pk)
            .first()
        )
        if not expense_payment:
            raise NotFound("Comprobante de egreso no encontrado en la empresa activa.")

        pdf_bytes, filename = PDFReceiptService.generate_expense_payment_pdf(
            expense_payment=expense_payment, user=request.user
        )
        download = request.query_params.get('download') in ['1', 'true', 'True']
        return _build_pdf_response(pdf_bytes, filename, download=download)

    @action(detail=False, methods=['get'], url_path=r'tenant-statement/(?P<pk>\d+)/pdf')
    def tenant_statement_pdf(self, request, pk=None):
        company = self.get_company()
        tenant = (
            Tenant.objects.select_related('legal_representative')
            .filter(company=company, pk=pk)
            .first()
        )
        if not tenant:
            raise NotFound("Inquilino no encontrado en la empresa activa.")

        pdf_bytes, filename = PDFReceiptService.generate_tenant_statement_pdf(
            company=company, tenant=tenant, user=request.user
        )
        download = request.query_params.get('download') in ['1', 'true', 'True']
        return _build_pdf_response(pdf_bytes, filename, download=download)

    @action(detail=False, methods=['get'], url_path='dashboard-kpis')
    def dashboard_kpis(self, request):
        period = request.query_params.get('period')
        building_id = request.query_params.get('building_id')
        try:
            data = FinancialAnalyticsService.get_dashboard_kpis(
                company=self.get_company(),
                period=period,
                building_id=int(building_id) if building_id else None,
            )
        except ValueError:
            raise DRFValidationError("Parámetros inválidos. Use period=AAAA-MM y building_id numérico.")
        return Response(data)

    @action(detail=False, methods=['get'], url_path='receivables-aging')
    def receivables_aging(self, request):
        as_of_str = request.query_params.get('as_of_date')
        building_id = request.query_params.get('building_id')
        as_of_date = None
        if as_of_str:
            try:
                as_of_date = date.fromisoformat(as_of_str)
            except ValueError:
                raise DRFValidationError({"as_of_date": "Use formato ISO AAAA-MM-DD."})

        data = FinancialAnalyticsService.get_receivables_aging(
            company=self.get_company(),
            as_of_date=as_of_date,
            building_id=int(building_id) if building_id else None,
        )
        return Response(data)

    @action(detail=False, methods=['get'], url_path='income-statement')
    def income_statement(self, request):
        building_id = request.query_params.get('building_id')
        data = FinancialAnalyticsService.get_income_statement(
            company=self.get_company(),
            period_from=request.query_params.get('period_from'),
            period_to=request.query_params.get('period_to'),
            building_id=int(building_id) if building_id else None,
        )
        return Response(data)


class DocumentPrintLogViewSet(CompanyScopedViewSetMixin, viewsets.ReadOnlyModelViewSet):
    """
    Consulta de auditoría de comprobantes PDF generados.
    """
    queryset = DocumentPrintLog.objects.select_related('printed_by', 'company').all()
    serializer_class = DocumentPrintLogSerializer
    permission_classes = [IsCompanySupervisorOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['document_type', 'printed_by']
    search_fields = ['document_number', 'printed_by__username']
    ordering = ['-printed_at']