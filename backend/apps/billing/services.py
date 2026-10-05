# apps/billing/services.py
from django.db import transaction
from apps.billing.models import Invoice, Payment

class BillingService:
    @staticmethod
    @transaction.atomic
    def apply_payment_to_invoice(payment: Payment):
        """
        Calcula y actualiza el saldo de la factura tras verificar un pago.
        """
        if not payment.is_verified:
            return

        invoice = payment.invoice
        # Descontar el pago del saldo pendiente
        invoice.balance_due -= payment.amount_paid

        if invoice.balance_due <= 0:
            invoice.balance_due = 0
            invoice.status = Invoice.InvoiceStatus.PAID
        else:
            invoice.status = Invoice.InvoiceStatus.PARTIALLY_PAID

        invoice.save()