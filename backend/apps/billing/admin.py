from django.contrib import admin
from apps.billing.models import Invoice, InvoiceDetail, Payment


class InvoiceDetailInline(admin.TabularInline):
    model = InvoiceDetail
    extra = 1


class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0
    readonly_fields = ('payment_date', 'amount_paid', 'reference_number')


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = (
        'invoice_number', 'get_tenant', 'contract', 'issue_date', 
        'due_date', 'total_amount', 'balance_due', 'status'
    )
    list_filter = ('status', 'company', 'currency', 'issue_date')
    search_fields = ('invoice_number', 'contract__contract_number', 'contract__tenant__business_name')
    raw_id_fields = ('contract',)
    date_hierarchy = 'issue_date'
    inlines = [InvoiceDetailInline, PaymentInline]

    def get_tenant(self, obj):
        return obj.contract.tenant.business_name
    get_tenant.short_description = "Arrendatario"

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(company=request.user.company)
        return qs.none()


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'invoice', 'payment_method', 'amount_paid', 
        'currency', 'reference_number', 'payment_date', 'is_verified'
    )
    list_filter = ('is_verified', 'payment_method', 'currency', 'payment_date')
    search_fields = ('invoice__invoice_number', 'reference_number')
    list_editable = ('is_verified',)
    date_hierarchy = 'payment_date'

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser:
            return qs
        if request.user.company:
            return qs.filter(invoice__company=request.user.company)
        return qs.none()