from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import ValidationError as DRFValidationError

from config.mixins import CompanyScopedSerializerMixin
from apps.companies.serializers import CurrencySerializer
from apps.register.serializers import TenantSerializer
from apps.billing.models import (
    BillingCharge,
    BillingConfiguration,
    Invoice,
    InvoiceTax,
    PaymentAllocation,
    PaymentMethod,
    PaymentOrder,
    PaymentOrderLine,
    Tax,
    TenantCredit,
)
from apps.billing.services import InvoiceService, PaymentService


class BillingConfigurationSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    default_invoice_currency_detail = CurrencySerializer(
        source='default_invoice_currency', read_only=True
    )

    class Meta:
        model = BillingConfiguration
        fields = [
            'id',
            'grace_days',
            'default_late_fee_percentage',
            'auto_apply_late_fees',
            'default_invoice_currency',
            'default_invoice_currency_detail',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']


class TaxSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    class Meta:
        model = Tax
        fields = [
            'id',
            'name',
            'code',
            'rate',
            'applies_to_foreign_currency',
            'description',
            'is_active',
        ]
        read_only_fields = ['id']


class PaymentMethodSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    method_type_display = serializers.CharField(source='get_method_type_display', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)

    class Meta:
        model = PaymentMethod
        fields = [
            'id',
            'name',
            'method_type',
            'method_type_display',
            'currency',
            'currency_detail',
            'requires_reference',
            'account_details',
            'is_active',
        ]
        read_only_fields = ['id']


class BillingChargeSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    tenant_name = serializers.CharField(source='tenant.business_name', read_only=True)
    contract_number = serializers.CharField(source='contract.contract_number', read_only=True)
    property_code = serializers.CharField(source='contract.property_unit.code', read_only=True)
    concept_display = serializers.CharField(source='get_concept_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)

    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total_paid = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    pending_principal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    pending_late_fee = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    pending_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = BillingCharge
        fields = [
            'id',
            'tenant',
            'tenant_name',
            'contract',
            'contract_number',
            'property_code',
            'period',
            'concept',
            'concept_display',
            'currency',
            'currency_detail',
            'base_amount',
            'late_fee_amount',
            'total_amount',
            'principal_paid',
            'late_fee_paid',
            'total_paid',
            'pending_principal',
            'pending_late_fee',
            'pending_amount',
            'issue_date',
            'grace_deadline',
            'late_fee_applied',
            'late_fee_applied_at',
            'status',
            'status_display',
            'notes',
        ]
        read_only_fields = [
            'id', 'late_fee_amount', 'principal_paid', 'late_fee_paid',
            'late_fee_applied', 'late_fee_applied_at',
        ]


class PaymentOrderLineInputSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    class Meta:
        model = PaymentOrderLine
        fields = [
            'payment_method',
            'currency',
            'amount_received',
            'exchange_rate',
            'reference_number',
        ]
        extra_kwargs = {'exchange_rate': {'required': False}}


class PaymentOrderLineOutputSerializer(serializers.ModelSerializer):
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)

    class Meta:
        model = PaymentOrderLine
        fields = [
            'id',
            'payment_method',
            'payment_method_name',
            'currency',
            'currency_code',
            'amount_received',
            'exchange_rate',
            'equivalent_amount',
            'reference_number',
        ]


class PaymentAllocationSerializer(serializers.ModelSerializer):
    period = serializers.CharField(source='charge.period', read_only=True)
    concept = serializers.CharField(source='charge.concept', read_only=True)
    concept_display = serializers.CharField(source='charge.get_concept_display', read_only=True)

    class Meta:
        model = PaymentAllocation
        fields = [
            'id',
            'charge',
            'period',
            'concept',
            'concept_display',
            'principal_applied',
            'late_fee_applied',
            'total_applied',
        ]


class InvoiceTaxSerializer(serializers.ModelSerializer):
    tax_name = serializers.CharField(source='tax.name', read_only=True)
    tax_code = serializers.CharField(source='tax.code', read_only=True)

    class Meta:
        model = InvoiceTax
        fields = ['id', 'tax', 'tax_name', 'tax_code', 'taxable_base', 'rate_snapshot', 'tax_amount']


class InvoiceSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    tenant_detail = TenantSerializer(source='tenant', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    tax_lines = InvoiceTaxSerializer(many=True, read_only=True)
    payment_order_numbers = serializers.SlugRelatedField(
        source='payment_orders', many=True, read_only=True, slug_field='order_number'
    )

    class Meta:
        model = Invoice
        fields = [
            'id',
            'internal_number',
            'fiscal_invoice_number',
            'fiscal_control_number',
            'tenant',
            'tenant_detail',
            'issue_date',
            'currency',
            'currency_detail',
            'subtotal_amount',
            'tax_amount',
            'total_amount',
            'status',
            'status_display',
            'payment_order_numbers',
            'tax_lines',
            'notes',
            'created_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
        ]
        read_only_fields = [
            'id', 'internal_number', 'subtotal_amount', 'tax_amount',
            'total_amount', 'status', 'created_by', 'voided_by',
            'voided_at', 'void_reason', 'created_at',
        ]


class InvoiceCreateFromOrdersSerializer(CompanyScopedSerializerMixin, serializers.Serializer):
    """Permite generar una factura posterior asociando una o varias Órdenes de Pago."""
    tenant = serializers.PrimaryKeyRelatedField(queryset=BillingCharge._meta.get_field('tenant').related_model.objects.all())
    payment_order_ids = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=False
    )
    tax_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, default=list
    )
    fiscal_invoice_number = serializers.CharField(required=False, allow_blank=True, default='')
    fiscal_control_number = serializers.CharField(required=False, allow_blank=True, default='')
    issue_date = serializers.DateField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True, allow_null=True)


class PaymentOrderSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    tenant_detail = TenantSerializer(source='tenant', read_only=True)
    currency_detail = CurrencySerializer(source='currency', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    target_concept_display = serializers.CharField(source='get_target_concept_display', read_only=True)
    invoice_detail = InvoiceSerializer(source='invoice', read_only=True)

    payment_lines = PaymentOrderLineOutputSerializer(many=True, read_only=True)
    allocations = PaymentAllocationSerializer(many=True, read_only=True)

    # Campos de entrada al registrar un pago
    lines = PaymentOrderLineInputSerializer(many=True, write_only=True)
    requires_invoice = serializers.BooleanField(write_only=True, required=False, default=False)
    tax_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False, default=list
    )
    fiscal_invoice_number = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=''
    )
    fiscal_control_number = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=''
    )

    class Meta:
        model = PaymentOrder
        fields = [
            'id',
            'order_number',
            'tenant',
            'tenant_detail',
            'payment_date',
            'currency',
            'currency_detail',
            'total_amount',
            'allocated_amount',
            'unallocated_amount',
            'target_concept',
            'target_concept_display',
            'invoice',
            'invoice_detail',
            'status',
            'status_display',
            'notes',
            'lines',
            'requires_invoice',
            'tax_ids',
            'fiscal_invoice_number',
            'fiscal_control_number',
            'payment_lines',
            'allocations',
            'registered_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
        ]
        read_only_fields = [
            'id', 'order_number', 'total_amount', 'allocated_amount',
            'unallocated_amount', 'invoice', 'status', 'registered_by',
            'voided_by', 'voided_at', 'void_reason', 'created_at',
        ]

    def create(self, validated_data):
        company = validated_data.pop('company')
        lines_data = validated_data.pop('lines')
        requires_invoice = validated_data.pop('requires_invoice', False)
        tax_ids = validated_data.pop('tax_ids', [])
        fiscal_invoice_number = validated_data.pop('fiscal_invoice_number', '')
        fiscal_control_number = validated_data.pop('fiscal_control_number', '')

        request = self.context.get('request')
        user = request.user if request and request.user.is_authenticated else None

        try:
            result = PaymentService.register_payment(
                company=company,
                tenant=validated_data['tenant'],
                currency=validated_data['currency'],
                lines_data=lines_data,
                payment_date=validated_data.get('payment_date'),
                target_concept=validated_data.get('target_concept'),
                notes=validated_data.get('notes'),
                requires_invoice=requires_invoice,
                tax_ids=tax_ids,
                fiscal_invoice_number=fiscal_invoice_number,
                fiscal_control_number=fiscal_control_number,
                user=user,
            )
            return result['payment_order']
        except DjangoValidationError as exc:
            raise DRFValidationError(
                exc.message_dict if hasattr(exc, 'message_dict') else exc.messages
            )


class TenantCreditSerializer(serializers.ModelSerializer):
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    source_order_number = serializers.CharField(source='source_payment_order.order_number', read_only=True)

    class Meta:
        model = TenantCredit
        fields = ['id', 'tenant', 'currency', 'currency_code', 'source_order_number', 'available_amount', 'created_at']


class VoidReasonSerializer(serializers.Serializer):
    reason = serializers.CharField(required=True, allow_blank=False, max_length=1000)