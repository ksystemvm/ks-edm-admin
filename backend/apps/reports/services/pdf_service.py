from io import BytesIO
from django.template.loader import render_to_string
from django.utils import timezone

try:
    from weasyprint import HTML as WeasyHTML
    WEASYPRINT_AVAILABLE = True
except (ImportError, OSError):
    WeasyHTML = None
    WEASYPRINT_AVAILABLE = False

try:
    from xhtml2pdf import pisa
    XHTML2PDF_AVAILABLE = True
except ImportError:
    pisa = None
    XHTML2PDF_AVAILABLE = False

from apps.companies.models import Company
from apps.register.models import Tenant
from apps.billing.models import (
    Invoice,
    InvoiceStatus,
    PaymentOrder,
    PaymentOrderStatus,
    TenantCredit,
)
from apps.billing.services import PaymentService
from apps.expenses.models import ExpensePayment, ExpensePaymentStatus
from apps.reports.models import DocumentPrintLog, PrintedDocumentType


class PDFReceiptService:
    """
    Renderiza plantillas HTML institucionales y las compila a bytes PDF mediante WeasyPrint.
    """

    @staticmethod
    def _compile_html_to_pdf(template_name: str, context: dict) -> bytes:
        html_string = render_to_string(template_name, context)

        if WEASYPRINT_AVAILABLE and WeasyHTML is not None:
            return WeasyHTML(string=html_string).write_pdf()

        if XHTML2PDF_AVAILABLE and pisa is not None:
            result = BytesIO()
            pdf_status = pisa.CreatePDF(src=html_string, dest=result, encoding='utf-8')
            if pdf_status.err:
                raise RuntimeError(f"Error al compilar la plantilla '{template_name}' a PDF con xhtml2pdf.")
            return result.getvalue()

        raise RuntimeError(
            "No hay ningún motor PDF disponible. Instala 'xhtml2pdf' o 'weasyprint' en el entorno virtual."
        )

    @staticmethod
    def _build_base_context(company: Company, user=None, title: str = "", is_voided: bool = False) -> dict:
        user_display = "Sistema"
        if user and getattr(user, 'is_authenticated', False):
            user_display = user.get_full_name().strip() or user.username

        return {
            'company': company,
            'document_title': title,
            'is_voided': is_voided,
            'generated_at': timezone.localtime(timezone.now()),
            'generated_by': user_display,
        }

    @classmethod
    def generate_payment_order_pdf(cls, *, payment_order: PaymentOrder, user=None) -> tuple[bytes, str]:
        """
        Genera el PDF del Recibo de Orden de Pago (OP-AAAA/MM/0001).
        """
        is_voided = payment_order.status == PaymentOrderStatus.VOIDED
        lines = payment_order.payment_lines.select_related('payment_method', 'currency').all()
        allocations = payment_order.allocations.select_related(
            'charge', 'charge__contract', 'charge__contract__property_unit'
        ).all()

        context = {
            **cls._build_base_context(
                company=payment_order.company,
                user=user,
                title=f"RECIBO DE ORDEN DE PAGO {payment_order.order_number}",
                is_voided=is_voided,
            ),
            'order': payment_order,
            'tenant': payment_order.tenant,
            'lines': lines,
            'allocations': allocations,
        }

        pdf_bytes = cls._compile_html_to_pdf('reports/payment_order_receipt.html', context)

        DocumentPrintLog.objects.create(
            company=payment_order.company,
            document_type=PrintedDocumentType.PAYMENT_ORDER,
            document_number=payment_order.order_number,
            object_id=payment_order.id,
            printed_by=user if getattr(user, 'is_authenticated', False) else None,
        )
        filename = f"{payment_order.order_number.replace('/', '-')}.pdf"
        return pdf_bytes, filename

    @classmethod
    def generate_invoice_pdf(cls, *, invoice: Invoice, user=None) -> tuple[bytes, str]:
        """
        Genera el PDF de la Factura con impuestos (INV-AAAA/MM/0001).
        """
        is_voided = invoice.status == InvoiceStatus.VOIDED
        tax_lines = invoice.tax_lines.select_related('tax').all()
        payment_orders = invoice.payment_orders.prefetch_related(
            'allocations', 'allocations__charge', 'allocations__charge__contract__property_unit'
        ).all()

        # Consolidar conceptos amortizados en las órdenes asociadas para mostrar detalle limpio en factura
        itemized_concepts = []
        for po in payment_orders:
            for alloc in po.allocations.all():
                itemized_concepts.append({
                    'order_number': po.order_number,
                    'period': alloc.charge.period,
                    'property_code': alloc.charge.contract.property_unit.code,
                    'concept': alloc.charge.get_concept_display(),
                    'principal': alloc.principal_applied,
                    'late_fee': alloc.late_fee_applied,
                    'total': alloc.total_applied,
                })

        context = {
            **cls._build_base_context(
                company=invoice.company,
                user=user,
                title=f"FACTURA {invoice.fiscal_invoice_number}",
                is_voided=is_voided,
            ),
            'invoice': invoice,
            'tenant': invoice.tenant,
            'tax_lines': tax_lines,
            'payment_orders': payment_orders,
            'itemized_concepts': itemized_concepts,
        }

        pdf_bytes = cls._compile_html_to_pdf('reports/invoice_document.html', context)

        DocumentPrintLog.objects.create(
            company=invoice.company,
            document_type=PrintedDocumentType.INVOICE,
            document_number=invoice.internal_number,
            object_id=invoice.id,
            printed_by=user if getattr(user, 'is_authenticated', False) else None,
        )
        filename = f"{invoice.internal_number.replace('/', '-')}.pdf"
        return pdf_bytes, filename

    @classmethod
    def generate_expense_payment_pdf(cls, *, expense_payment: ExpensePayment, user=None) -> tuple[bytes, str]:
        """
        Genera el PDF del Comprobante de Egreso / Pago a Proveedor (CE-AAAA/MM/0001).
        """
        is_voided = expense_payment.status == ExpensePaymentStatus.VOIDED
        lines = expense_payment.payment_lines.select_related('payment_method', 'currency').all()
        allocations = expense_payment.allocations.select_related(
            'expense', 'expense__category', 'expense__building'
        ).all()

        context = {
            **cls._build_base_context(
                company=expense_payment.company,
                user=user,
                title=f"COMPROBANTE DE EGRESO {expense_payment.payment_number}",
                is_voided=is_voided,
            ),
            'payment': expense_payment,
            'provider': expense_payment.provider,
            'lines': lines,
            'allocations': allocations,
        }

        pdf_bytes = cls._compile_html_to_pdf('reports/expense_payment_receipt.html', context)

        DocumentPrintLog.objects.create(
            company=expense_payment.company,
            document_type=PrintedDocumentType.EXPENSE_PAYMENT,
            document_number=expense_payment.payment_number,
            object_id=expense_payment.id,
            printed_by=user if getattr(user, 'is_authenticated', False) else None,
        )
        filename = f"{expense_payment.payment_number.replace('/', '-')}.pdf"
        return pdf_bytes, filename

    @classmethod
    def generate_tenant_statement_pdf(cls, *, company: Company, tenant: Tenant, user=None) -> tuple[bytes, str]:
        """
        Genera el Estado de Cuenta PDF con deudas pendientes por período y saldos a favor.
        """
        debts_info = PaymentService.analyze_tenant_debts(company=company, tenant=tenant)
        credits = TenantCredit.objects.select_related('currency', 'source_payment_order').filter(
            company=company,
            tenant=tenant,
            available_amount__gt=0,
        )
        recent_orders = PaymentOrder.objects.select_related('currency').filter(
            company=company,
            tenant=tenant,
            status=PaymentOrderStatus.CONFIRMED,
        ).order_by('-payment_date', '-order_number')[:10]

        context = {
            **cls._build_base_context(
                company=company,
                user=user,
                title=f"ESTADO DE CUENTA - {tenant.business_name}",
                is_voided=False,
            ),
            'tenant': tenant,
            'debts': debts_info['debts_ordered_oldest_first'],
            'totals_by_currency': debts_info['total_pending_by_currency'],
            'oldest_debt_period': debts_info['oldest_debt_period'],
            'credits': credits,
            'recent_orders': recent_orders,
        }

        pdf_bytes = cls._compile_html_to_pdf('reports/tenant_statement.html', context)

        ref_code = f"EC-{tenant.tax_id}-{timezone.now():%Y%m%d}"
        DocumentPrintLog.objects.create(
            company=company,
            document_type=PrintedDocumentType.TENANT_STATEMENT,
            document_number=ref_code,
            object_id=tenant.id,
            printed_by=user if getattr(user, 'is_authenticated', False) else None,
        )
        filename = f"Estado_Cuenta_{tenant.tax_id}.pdf"
        return pdf_bytes, filename