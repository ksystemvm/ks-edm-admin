import logging
from datetime import date
from celery import shared_task
from django.core.mail import send_mail
from apps.contracts.models import Contract
from apps.billing.models import Invoice

logger = logging.getLogger(__name__)


@shared_task(name="contracts.update_expired_contracts")
def update_expired_contracts_task():
    """
    Cambia automáticamente el estado a EXPIRED para contratos cuya fecha de fin ha transcurrido.
    """
    today = date.today()
    expired_contracts = Contract.objects.filter(
        status=Contract.ContractStatus.ACTIVE,
        end_date__lt=today
    )

    updated_count = expired_contracts.update(status=Contract.ContractStatus.EXPIRED)
    logger.info(f"Se actualizaron {updated_count} contratos a estado VENCIDO (EXPIRED).")
    return f"{updated_count} contratos actualizados."


@shared_task(name="contracts.send_payment_reminders")
def send_payment_reminders_task():
    """
    Envia correos de notificación a los arrendatarios con facturas pendientes por vencer o vencidas.
    """
    today = date.today()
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