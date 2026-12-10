# import django_filters
# from apps.billing.models import Invoice, Payment


# class InvoiceFilter(django_filters.FilterSet):
#     """Filtros avanzados para Facturas y Recibos de Cobro."""
#     issue_date_gte = django_filters.DateFilter(
#         field_name='issue_date', lookup_expr='gte', label='Fecha emisión (Desde)'
#     )
#     issue_date_lte = django_filters.DateFilter(
#         field_name='issue_date', lookup_expr='lte', label='Fecha emisión (Hasta)'
#     )
#     due_date_gte = django_filters.DateFilter(
#         field_name='due_date', lookup_expr='gte', label='Fecha vencimiento (Desde)'
#     )
#     due_date_lte = django_filters.DateFilter(
#         field_name='due_date', lookup_expr='lte', label='Fecha vencimiento (Hasta)'
#     )
#     has_pending_balance = django_filters.BooleanFilter(
#         method='filter_pending_balance', label='¿Tiene saldo pendiente de cobro?'
#     )

#     class Meta:
#         model = Invoice
#         fields = [
#             'company', 'contract', 'status', 'currency',
#             'issue_date_gte', 'issue_date_lte',
#             'due_date_gte', 'due_date_lte',
#             'has_pending_balance'
#         ]

#     def filter_pending_balance(self, queryset, name, value):
#         if value is True:
#             return queryset.filter(balance_due__gt=0)
#         elif value is False:
#             return queryset.filter(balance_due=0)
#         return queryset


# class PaymentFilter(django_filters.FilterSet):
#     """Filtros avanzados para Registros de Pagos."""
#     payment_date_gte = django_filters.DateFilter(
#         field_name='payment_date', lookup_expr='gte', label='Fecha de pago (Desde)'
#     )
#     payment_date_lte = django_filters.DateFilter(
#         field_name='payment_date', lookup_expr='lte', label='Fecha de pago (Hasta)'
#     )

#     class Meta:
#         model = Payment
#         fields = [
#             'invoice', 'payment_method', 'currency', 'is_verified',
#             'payment_date_gte', 'payment_date_lte'
#         ]