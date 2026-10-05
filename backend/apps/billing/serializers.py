from rest_framework import serializers
from apps.billing.models import Invoice, InvoiceDetail, Payment
from apps.contracts.serializers import ContractSerializer


class InvoiceDetailSerializer(serializers.ModelSerializer):
    """Serializer para cada ítem desglosado de la factura."""
    class Meta:
        model = InvoiceDetail
        fields = ['id', 'invoice', 'concept', 'amount']


class PaymentSerializer(serializers.ModelSerializer):
    """Serializer para la recepción y verificación de pagos recibidos."""
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'invoice', 'payment_method', 'payment_method_display',
            'amount_paid', 'currency', 'exchange_rate', 'reference_number',
            'payment_date', 'receipt_voucher', 'is_verified'
        ]


class InvoiceSerializer(serializers.ModelSerializer):
    """Serializer para Facturas / Cuentas por Cobrar."""
    details = InvoiceDetailSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    contract_detail = ContractSerializer(source='contract', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'company', 'contract', 'contract_detail', 'invoice_number',
            'issue_date', 'due_date', 'currency', 'rent_subtotal',
            'maintenance_subtotal', 'surveillance_subtotal', 'late_fee_amount',
            'total_amount', 'balance_due', 'status', 'status_display',
            'details', 'payments'
        ]