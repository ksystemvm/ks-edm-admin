import logging
from datetime import date
from decimal import Decimal
from celery import shared_task
from django.db import transaction
from django.core.mail import send_mail
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from apps.contracts.models import Contract
from apps.billing.models import Invoice, InvoiceDetail
from apps.billing.utils import render_to_pdf

logger = logging.getLogger(__name__)


@shared_task(name="billing.send_invoice_email")
def send_invoice_email_task(invoice_id: int):
    """
    Genera el PDF de la factura y la envía adjunta por correo electrónico al arrendatario.
    """
    try:
        invoice = Invoice.objects.select_related(
            'company', 'contract__tenant', 'contract__properties__floor__building', 'currency'
        ).prefetch_related('details').get(id=invoice_id)

        tenant = invoice.contract.tenant
        if not tenant.email:
            logger.warning(f"El arrendatario {tenant.business_name} no tiene correo registrado.")
            return "Arrendatario sin correo electrónico registrado."

        # 1. Renderizar contenido del correo en HTML
        html_content = render_to_string('billing/emails/invoice_notification.html', {'invoice': invoice})
        text_content = strip_tags(html_content)

        # 2. Generar el PDF en memoria
        pdf_bytes = render_to_pdf('billing/invoice_pdf.html', {'invoice': invoice})

        # 3. Construir y enviar el correo electrónico
        subject = f"Factura #{invoice.invoice_number} - {invoice.company.name}"
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email='no-reply@ksrental.com',
            to=[tenant.email]
        )
        email.attach_alternative(html_content, "text/html")

        if pdf_bytes:
            filename = f"Factura_{invoice.invoice_number}.pdf"
            email.attach(filename, pdf_bytes, 'application/pdf')

        email.send(fail_silently=False)
        logger.info(f"Correo con factura #{invoice.invoice_number} enviado exitosamente a {tenant.email}.")
        return f"Factura #{invoice.invoice_number} enviada a {tenant.email}."

    except Invoice.DoesNotExist:
        logger.error(f"No se encontró la factura con ID #{invoice_id}.")
        return f"Factura #{invoice_id} no encontrada."
    except Exception as e:
        logger.error(f"Error enviando correo de factura #{invoice_id}: {str(e)}")
        raise e


@shared_task(name="billing.generate_monthly_invoices")
def generate_monthly_invoices_task():
    """
    Genera automáticamente las facturas mensuales para todos los contratos activos
    y desencadena la tarea de envío por correo electrónico.
    """
    today = date.today()
    current_year = today.year
    current_month = today.month

    active_contracts = Contract.objects.filter(
        status=Contract.ContractStatus.ACTIVE,
        start_date__lte=today,
        end_date__gte=today
    ).select_related('company', 'tenant', 'currency', 'properties')

    invoices_created = 0
    skipped_contracts = 0

    for contract in active_contracts:
        already_invoiced = Invoice.objects.filter(
            contract=contract,
            issue_date__year=current_year,
            issue_date__month=current_month
        ).exists()

        if already_invoiced:
            skipped_contracts += 1
            continue

        try:
            with transaction.atomic():
                invoice_number = f"INV-{current_year}{current_month:02d}-{contract.id:04d}"
                due_date = date(current_year, current_month, 5)

                total_amount = (
                    contract.rent_amount + 
                    contract.maintenance_fee + 
                    contract.surveillance_fee
                )

                invoice = Invoice.objects.create(
                    company=contract.company,
                    contract=contract,
                    invoice_number=invoice_number,
                    issue_date=today,
                    due_date=due_date,
                    currency=contract.currency,
                    rent_subtotal=contract.rent_amount,
                    maintenance_subtotal=contract.maintenance_fee,
                    surveillance_subtotal=contract.surveillance_fee,
                    late_fee_amount=Decimal('0.00'),
                    total_amount=total_amount,
                    balance_due=total_amount,
                    status=Invoice.InvoiceStatus.PENDING
                )

                if contract.rent_amount > 0:
                    InvoiceDetail.objects.create(
                        invoice=invoice,
                        concept=f"Canon de Arrendamiento - Mes {current_month}/{current_year}",
                        amount=contract.rent_amount
                    )

                if contract.maintenance_fee > 0:
                    InvoiceDetail.objects.create(
                        invoice=invoice,
                        concept=f"Cuota de Mantenimiento / Condominio - Mes {current_month}/{current_year}",
                        amount=contract.maintenance_fee
                    )

                if contract.surveillance_fee > 0:
                    InvoiceDetail.objects.create(
                        invoice=invoice,
                        concept=f"Servicio de Vigilancia y Seguridad - Mes {current_month}/{current_year}",
                        amount=contract.surveillance_fee
                    )

                invoices_created += 1

                # Enviar correo con el PDF adjunto
                current_invoice_id = invoice.id
                transaction.on_commit(
                    lambda inv_id=current_invoice_id: send_invoice_email_task.delay(inv_id)
                )

        except Exception as e:
            logger.error(f"Error generando factura para contrato #{contract.contract_number}: {str(e)}")

    logger.info(f"Proceso finalizado: {invoices_created} facturas creadas, {skipped_contracts} omitidas.")
    return f"Proceso finalizado: {invoices_created} facturas creadas."


@shared_task(name="billing.send_payment_reminders")
def send_payment_reminders_task():
    """Envía correos de notificación a los arrendatarios con facturas pendientes por vencer o vencidas."""
    pending_invoices = Invoice.objects.filter(
        status__in=[Invoice.InvoiceStatus.PENDING, Invoice.InvoiceStatus.PARTIALLY_PAID],
        balance_due__gt=0
    ).select_related('contract__tenant')

    emails_sent = 0
    for invoice in pending_invoices:
        tenant = invoice.contract.tenant
        if tenant.email:
            send_mail(
                subject=f"Recordatorio de Pago - Factura #{invoice.invoice_number}",
                message=f"Estimado(a) {tenant.business_name},\n\nLe recordamos que tiene un saldo pendiente de {invoice.balance_due} {invoice.currency.code} correspondiente a la factura #{invoice.invoice_number} con fecha de vencimiento {invoice.due_date}.\n\nPor favor, realice su pago a la brevedad posible.",
                from_email='no-reply@ksrental.com',
                recipient_list=[tenant.email],
                fail_silently=True
            )
            emails_sent += 1

    return f"{emails_sent} recordatorios enviados."


