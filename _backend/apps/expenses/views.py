from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response

from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyStaffOrReadOnly, IsCompanySupervisorOrAdmin
from apps.billing.serializers import VoidReasonSerializer
from apps.expenses.models import (
    Expense,
    ExpenseCategory,
    ExpensePayment,
    MaintenanceOrder,
    MaintenanceStatus,
)
from apps.expenses.serializers import (
    ExpenseCategorySerializer,
    ExpensePaymentSerializer,
    ExpenseSerializer,
    MaintenanceOrderSerializer,
    MaintenanceToExpenseSerializer,
)
from apps.expenses.services import (
    ExpensePaymentService,
    ExpenseService,
    MaintenanceService,
)


class ExpenseCategoryViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = ExpenseCategory.objects.all()
    serializer_class = ExpenseCategorySerializer
    permission_classes = [IsCompanySupervisorOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'code']


class MaintenanceOrderViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Órdenes de Mantenimiento Preventivo y Correctivo.
    - POST /api/expenses/maintenance-orders/{id}/complete/ -> Marca como completada.
    - POST /api/expenses/maintenance-orders/{id}/create-expense/ -> Convierte en Gasto / Cuenta por Pagar.
    """
    queryset = (
        MaintenanceOrder.objects.select_related(
            'building', 'property_unit', 'provider', 'assigned_worker', 'currency', 'company'
        ).all()
    )
    serializer_class = MaintenanceOrderSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['building', 'property_unit', 'provider', 'priority', 'status']
    search_fields = ['order_number', 'title', 'building__name', 'property_unit__code', 'provider__name']
    ordering = ['-scheduled_date', '-order_number']

    @action(detail=True, methods=['post'], url_path='complete')
    def complete(self, request, pk=None):
        order = self.get_object()
        try:
            updated = MaintenanceService.complete_order(
                order=order,
                completed_date=request.data.get('completed_date'),
                completion_notes=request.data.get('completion_notes'),
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=['post'], url_path='create-expense')
    def create_expense(self, request, pk=None):
        order = self.get_object()
        serializer = MaintenanceToExpenseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data['category'].company_id != self.get_company().id:
            raise DRFValidationError({"category": "La categoría no pertenece a la empresa activa."})

        try:
            expense = MaintenanceService.convert_to_expense(
                order=order,
                category=data['category'],
                currency=data['currency'],
                subtotal_amount=data['subtotal_amount'],
                tax_amount=data['tax_amount'],
                document_type=data['document_type'],
                supplier_invoice_number=data.get('supplier_invoice_number'),
                supplier_control_number=data.get('supplier_control_number'),
                issue_date=data.get('issue_date'),
                due_date=data.get('due_date'),
                user=request.user,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)

        return Response(ExpenseSerializer(expense).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='cancel', permission_classes=[IsCompanySupervisorOrAdmin])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status == MaintenanceStatus.COMPLETED:
            raise DRFValidationError("No se puede cancelar una orden ya completada.")
        order.status = MaintenanceStatus.CANCELLED
        order.save(update_fields=['status', 'updated_at'])
        return Response(self.get_serializer(order).data)


class ExpenseViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Gastos y Cuentas por Pagar a Proveedores.
    - GET /api/expenses/records/summary-by-category/ -> Consolidado de gastos por categoría.
    - GET /api/expenses/records/cash-flow/?period=2026-11 -> Flujo de caja neto (Ingresos vs Egresos).
    """
    queryset = (
        Expense.objects.select_related(
            'category', 'provider', 'building', 'property_unit', 'maintenance_order', 'currency', 'company'
        ).all()
    )
    serializer_class = ExpenseSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['period', 'category', 'provider', 'building', 'property_unit', 'currency', 'status']
    search_fields = [
        'expense_number', 'supplier_invoice_number', 'description',
        'provider__name', 'building__name', 'property_unit__code'
    ]
    ordering = ['-issue_date', '-expense_number']

    @action(detail=False, methods=['get'], url_path='summary-by-category')
    def summary_by_category(self, request):
        data = ExpenseService.get_summary_by_category(
            company=self.get_company(),
            period=request.query_params.get('period'),
            building_id=request.query_params.get('building_id'),
        )
        return Response(data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='cash-flow')
    def cash_flow(self, request):
        try:
            data = ExpenseService.get_net_cash_flow(
                company=self.get_company(),
                period=request.query_params.get('period'),
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)
        return Response(data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='void', permission_classes=[IsCompanySupervisorOrAdmin])
    def void(self, request, pk=None):
        expense = self.get_object()
        serializer = VoidReasonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            voided = ExpenseService.void_expense(
                expense=expense,
                user=request.user,
                reason=serializer.validated_data['reason'],
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)
        return Response(self.get_serializer(voided).data)


class ExpensePaymentViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Registro de Comprobantes de Egreso / Pagos a Proveedores.
    """
    queryset = (
        ExpensePayment.objects.select_related('provider', 'currency', 'registered_by', 'voided_by', 'company')
        .prefetch_related('payment_lines', 'payment_lines__payment_method', 'allocations', 'allocations__expense')
        .all()
    )
    serializer_class = ExpensePaymentSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['provider', 'currency', 'status', 'payment_date']
    search_fields = ['payment_number', 'provider__name', 'payment_lines__reference_number']
    ordering = ['-payment_date', '-payment_number']

    @action(detail=True, methods=['post'], url_path='void', permission_classes=[IsCompanySupervisorOrAdmin])
    def void(self, request, pk=None):
        expense_payment = self.get_object()
        serializer = VoidReasonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            voided = ExpensePaymentService.void_payment(
                expense_payment=expense_payment,
                user=request.user,
                reason=serializer.validated_data['reason'],
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)
        return Response(self.get_serializer(voided).data)