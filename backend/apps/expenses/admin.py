from django.contrib import admin
from apps.billing.admin import CompanyScopedAdminMixin
from apps.expenses.models import (
    Expense,
    ExpenseCategory,
    ExpensePayment,
    ExpensePaymentAllocation,
    ExpensePaymentLine,
    MaintenanceOrder,
)


@admin.register(ExpenseCategory)
class ExpenseCategoryAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = ('name', 'code', 'is_active', 'company')
    list_filter = ('is_active', 'company')
    search_fields = ('name', 'code')


@admin.register(MaintenanceOrder)
class MaintenanceOrderAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'order_number',
        'title',
        'building',
        'property_unit',
        'provider',
        'priority',
        'status',
        'scheduled_date',
        'estimated_cost',
        'company',
    )
    list_filter = ('status', 'priority', 'building', 'company')
    search_fields = ('order_number', 'title', 'provider__name', 'property_unit__code')
    raw_id_fields = ('building', 'property_unit', 'provider', 'assigned_worker')
    readonly_fields = ('order_number', 'created_by', 'created_at', 'updated_at')


@admin.register(Expense)
class ExpenseAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'expense_number',
        'period',
        'category',
        'provider',
        'building',
        'currency',
        'total_amount',
        'paid_amount',
        'pending_amount_display',
        'status',
        'company',
    )
    list_filter = ('status', 'period', 'category', 'currency', 'company')
    search_fields = ('expense_number', 'supplier_invoice_number', 'description', 'provider__name')
    raw_id_fields = ('provider', 'building', 'property_unit', 'maintenance_order')
    readonly_fields = (
        'expense_number', 'total_amount', 'paid_amount', 'created_by',
        'voided_by', 'voided_at', 'created_at', 'updated_at'
    )

    @admin.display(description="Saldo Pendiente")
    def pending_amount_display(self, obj):
        return f"{obj.pending_amount} {obj.currency.code}"


class ExpensePaymentLineInline(admin.TabularInline):
    model = ExpensePaymentLine
    extra = 0
    fields = ('payment_method', 'currency', 'amount_paid', 'exchange_rate', 'equivalent_amount', 'reference_number')
    readonly_fields = ('equivalent_amount',)


class ExpensePaymentAllocationInline(admin.TabularInline):
    model = ExpensePaymentAllocation
    extra = 0
    fields = ('expense', 'amount_applied')
    readonly_fields = ('expense', 'amount_applied')
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(ExpensePayment)
class ExpensePaymentAdmin(CompanyScopedAdminMixin, admin.ModelAdmin):
    list_display = (
        'payment_number',
        'payment_date',
        'provider',
        'currency',
        'total_amount',
        'allocated_amount',
        'status',
        'company',
    )
    list_filter = ('status', 'payment_date', 'currency', 'company')
    search_fields = ('payment_number', 'provider__name', 'payment_lines__reference_number')
    raw_id_fields = ('provider',)
    readonly_fields = (
        'payment_number', 'total_amount', 'allocated_amount',
        'registered_by', 'voided_by', 'voided_at', 'created_at', 'updated_at'
    )
    inlines = [ExpensePaymentLineInline, ExpensePaymentAllocationInline]