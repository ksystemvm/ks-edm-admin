from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from config.mixins import CompanyScopedSerializerMixin
from apps.expenses.models import (
    Expense,
    ExpenseCategory,
    ExpenseDocumentType,
    ExpensePayment,
    ExpensePaymentAllocation,
    ExpensePaymentLine,
    MaintenanceOrder,
)
from apps.expenses.services import ExpensePaymentService


class ExpenseCategorySerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    class Meta:
        model = ExpenseCategory
        fields = ['id', 'name', 'code', 'description', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class MaintenanceOrderSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    building_name = serializers.CharField(source='building.name', read_only=True)
    property_code = serializers.CharField(source='property_unit.code', read_only=True)
    provider_name = serializers.CharField(source='provider.name', read_only=True)
    assigned_worker_name = serializers.CharField(source='assigned_worker.full_name', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = MaintenanceOrder
        fields = [
            'id',
            'order_number',
            'building',
            'building_name',
            'property_unit',
            'property_code',
            'provider',
            'provider_name',
            'assigned_worker',
            'assigned_worker_name',
            'title',
            'description',
            'priority',
            'priority_display',
            'status',
            'status_display',
            'scheduled_date',
            'completed_date',
            'currency',
            'currency_code',
            'estimated_cost',
            'completion_notes',
            'created_by',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'order_number', 'created_by', 'created_at', 'updated_at']

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['created_by'] = request.user
        return super().create(validated_data)


class MaintenanceToExpenseSerializer(serializers.Serializer):
    category = serializers.PrimaryKeyRelatedField(queryset=ExpenseCategory.objects.all())
    currency = serializers.PrimaryKeyRelatedField(queryset=Expense._meta.get_field('currency').related_model.objects.all())
    subtotal_amount = serializers.DecimalField(max_digits=14, decimal_places=2)
    tax_amount = serializers.DecimalField(max_digits=14, decimal_places=2, default='0.00')
    document_type = serializers.ChoiceField(choices=ExpenseDocumentType.choices, default=ExpenseDocumentType.INVOICE)
    supplier_invoice_number = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)
    supplier_control_number = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)
    issue_date = serializers.DateField(required=False)
    due_date = serializers.DateField(required=False, allow_null=True)


class ExpenseSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    provider_name = serializers.CharField(source='provider.name', read_only=True)
    building_name = serializers.CharField(source='building.name', read_only=True)
    property_code = serializers.CharField(source='property_unit.code', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    document_type_display = serializers.CharField(source='get_document_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    pending_amount = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Expense
        fields = [
            'id',
            'expense_number',
            'period',
            'category',
            'category_name',
            'provider',
            'provider_name',
            'building',
            'building_name',
            'property_unit',
            'property_code',
            'maintenance_order',
            'document_type',
            'document_type_display',
            'supplier_invoice_number',
            'supplier_control_number',
            'issue_date',
            'due_date',
            'currency',
            'currency_code',
            'subtotal_amount',
            'tax_amount',
            'total_amount',
            'paid_amount',
            'pending_amount',
            'status',
            'status_display',
            'description',
            'notes',
            'created_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'expense_number',
            'total_amount',
            'paid_amount',
            'pending_amount',
            'status',
            'created_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
            'updated_at',
        ]

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['created_by'] = request.user
        return super().create(validated_data)


class ExpensePaymentLineInputSerializer(serializers.Serializer):
    payment_method = serializers.PrimaryKeyRelatedField(
        queryset=ExpensePaymentLine._meta.get_field('payment_method').related_model.objects.all()
    )
    currency = serializers.PrimaryKeyRelatedField(
        queryset=ExpensePaymentLine._meta.get_field('currency').related_model.objects.all()
    )
    amount_paid = serializers.DecimalField(max_digits=14, decimal_places=2)
    exchange_rate = serializers.DecimalField(max_digits=16, decimal_places=6, required=False, allow_null=True)
    reference_number = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)


class ExpensePaymentLineSerializer(serializers.ModelSerializer):
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)

    class Meta:
        model = ExpensePaymentLine
        fields = [
            'id',
            'payment_method',
            'payment_method_name',
            'currency',
            'currency_code',
            'amount_paid',
            'exchange_rate',
            'equivalent_amount',
            'reference_number',
        ]


class ExpensePaymentAllocationSerializer(serializers.ModelSerializer):
    expense_number = serializers.CharField(source='expense.expense_number', read_only=True)
    expense_period = serializers.CharField(source='expense.period', read_only=True)
    expense_description = serializers.CharField(source='expense.description', read_only=True)

    class Meta:
        model = ExpensePaymentAllocation
        fields = ['id', 'expense', 'expense_number', 'expense_period', 'expense_description', 'amount_applied']


class ExpensePaymentSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    provider_name = serializers.CharField(source='provider.name', read_only=True)
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    lines = ExpensePaymentLineInputSerializer(many=True, write_only=True)
    expense_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, write_only=True
    )
    payment_lines = ExpensePaymentLineSerializer(many=True, read_only=True)
    allocations = ExpensePaymentAllocationSerializer(many=True, read_only=True)

    class Meta:
        model = ExpensePayment
        fields = [
            'id',
            'payment_number',
            'provider',
            'provider_name',
            'payment_date',
            'currency',
            'currency_code',
            'total_amount',
            'allocated_amount',
            'status',
            'status_display',
            'notes',
            'lines',
            'expense_ids',
            'payment_lines',
            'allocations',
            'registered_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
        ]
        read_only_fields = [
            'id',
            'payment_number',
            'total_amount',
            'allocated_amount',
            'status',
            'registered_by',
            'voided_by',
            'voided_at',
            'void_reason',
            'created_at',
        ]

    def create(self, validated_data):
        lines_data = validated_data.pop('lines')
        expense_ids = validated_data.pop('expense_ids', None)
        request = self.context['request']
        company = validated_data.get('company') or request.company

        try:
            return ExpensePaymentService.register_payment(
                company=company,
                currency=validated_data['currency'],
                lines_data=lines_data,
                provider=validated_data.get('provider'),
                expense_ids=expense_ids,
                payment_date=validated_data.get('payment_date'),
                notes=validated_data.get('notes'),
                user=request.user,
            )
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)