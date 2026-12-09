from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response

from config.mixins import CompanyScopedViewSetMixin
from config.permissions import (
    IsCompanyAdmin,
    IsCompanyStaffOrReadOnly,
    IsCompanySupervisorOrAdmin,
)
from apps.register.models import Tenant
from apps.billing.models import (
    BillingCharge,
    BillingConfiguration,
    ChargeStatus,
    Invoice,
    PaymentMethod,
    PaymentOrder,
    Tax,
    TenantCredit,
)
from apps.billing.serializers import (
    BillingChargeSerializer,
    BillingConfigurationSerializer,
    InvoiceCreateFromOrdersSerializer,
    InvoiceSerializer,
    PaymentMethodSerializer,
    PaymentOrderSerializer,
    TaxSerializer,
    TenantCreditSerializer,
    VoidReasonSerializer,
)
from apps.billing.services import (
    BillingChargeService,
    BillingConfigurationService,
    InvoiceService,
    PaymentService,
)


class BillingConfigurationViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = BillingConfiguration.objects.select_related('default_invoice_currency', 'company').all()
    serializer_class = BillingConfigurationSerializer
    permission_classes = [IsCompanyAdmin]

    @action(detail=False, methods=['get'], url_path='current')
    def current(self, request):
        config = BillingConfigurationService.get_or_create_config(self.get_company())
        return Response(self.get_serializer(config).data)


class TaxViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Tax.objects.all()
    serializer_class = TaxSerializer
    permission_classes = [IsCompanyAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['is_active', 'applies_to_foreign_currency']
    search_fields = ['name', 'code']


class PaymentMethodViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = PaymentMethod.objects.select_related('currency', 'company').all()
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsCompanySupervisorOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['method_type', 'currency', 'is_active']
    search_fields = ['name', 'account_details']


class BillingChargeViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Cargos Mensuales por responsabilidad de pago:
    - POST /api/billing/charges/generate-monthly/ -> Genera cargos del período (ej. 2026-11).
    - POST /api/billing/charges/apply-late-fees/  -> Aplica mora tras 6 días de gracia.
    - GET  /api/billing/charges/accumulated-summary/ -> Montos globales acumulados por concepto.
    - GET  /api/billing/charges/tenant-statement/?tenant_id=X -> Estado de cuenta y saldo pendiente.
    """
    queryset = (
        BillingCharge.objects.select_related(
            'tenant', 'contract', 'contract__property_unit', 'currency', 'company'
        ).all()
    )
    serializer_class = BillingChargeSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['tenant', 'contract', 'period', 'concept', 'currency', 'status']
    search_fields = [
        'period', 'tenant__business_name', 'tenant__tax_id',
        'contract__contract_number', 'contract__property_unit__code'
    ]
    ordering_fields = ['period', 'issue_date', 'grace_deadline', 'base_amount']
    ordering = ['period', 'tenant__business_name', 'concept']

    @action(detail=False, methods=['post'], url_path='generate-monthly')
    def generate_monthly(self, request):
        period = request.data.get('period')
        tenant_id = request.data.get('tenant_id')
        if not period:
            raise DRFValidationError({"period": "Debe indicar el período en formato AAAA-MM (ej. 2026-11)."})

        tenant = None
        if tenant_id:
            tenant = Tenant.objects.filter(company=self.get_company(), id=tenant_id).first()
            if not tenant:
                raise DRFValidationError({"tenant_id": "Inquilino no encontrado en la empresa activa."})

        try:
            summary = BillingChargeService.generate_monthly_charges(
                company=self.get_company(),
                period=period,
                tenant=tenant,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)

        return Response(summary, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='apply-late-fees')
    def apply_late_fees(self, request):
        summary = BillingChargeService.apply_overdue_late_fees(company=self.get_company())
        return Response(summary, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='accumulated-summary')
    def accumulated_summary(self, request):
        period = request.query_params.get('period')
        tenant_id = request.query_params.get('tenant_id')
        data = BillingChargeService.get_global_accumulated_by_responsibility(
            company=self.get_company(),
            period=period,
            tenant_id=tenant_id,
        )
        return Response(data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='tenant-statement')
    def tenant_statement(self, request):
        tenant_id = request.query_params.get('tenant_id')
        target_concept = request.query_params.get('target_concept')
        if not tenant_id:
            raise DRFValidationError({"tenant_id": "Debe indicar el parámetro tenant_id."})

        tenant = Tenant.objects.filter(company=self.get_company(), id=tenant_id).first()
        if not tenant:
            raise DRFValidationError({"tenant_id": "Inquilino no encontrado."})

        debts_info = PaymentService.analyze_tenant_debts(
            company=self.get_company(),
            tenant=tenant,
            target_concept=target_concept,
        )
        credits = TenantCreditSerializer(
            TenantCredit.objects.filter(company=self.get_company(), tenant=tenant, available_amount__gt=0),
            many=True,
        ).data
        accumulated_by_concept = BillingChargeService.get_global_accumulated_by_responsibility(
            company=self.get_company(),
            tenant_id=tenant.id,
        )

        return Response({
            **debts_info,
            'accumulated_by_responsibility': accumulated_by_concept,
            'available_credits': credits,
        })

    @action(detail=True, methods=['post'], url_path='waive', permission_classes=[IsCompanyAdmin])
    def waive(self, request, pk=None):
        """Exonera un cargo puntual (solo Administradores)."""
        charge = self.get_object()
        if charge.total_paid > 0:
            raise DRFValidationError("No se puede exonerar un cargo que ya posee abonos registrados.")
        charge.status = ChargeStatus.WAIVED
        charge.notes = request.data.get('reason', 'Exonerado por Administración')
        charge.save(update_fields=['status', 'notes', 'updated_at'])
        return Response(self.get_serializer(charge).data)


class PaymentOrderViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Registro de Órdenes de Pago (sin impuesto) con asignación cronológica FIFO
    o dirigida a una responsabilidad específica.
    """
    queryset = (
        PaymentOrder.objects.select_related(
            'tenant', 'currency', 'invoice', 'registered_by', 'voided_by', 'company'
        )
        .prefetch_related('payment_lines', 'payment_lines__payment_method', 'allocations', 'allocations__charge')
        .all()
    )
    serializer_class = PaymentOrderSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['tenant', 'currency', 'status', 'target_concept', 'payment_date']
    search_fields = ['order_number', 'tenant__business_name', 'tenant__tax_id', 'payment_lines__reference_number']
    ordering = ['-payment_date', '-order_number']

    @action(detail=True, methods=['post'], url_path='void', permission_classes=[IsCompanySupervisorOrAdmin])
    def void(self, request, pk=None):
        payment_order = self.get_object()
        serializer = VoidReasonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            voided = PaymentService.void_payment_order(
                payment_order=payment_order,
                user=request.user,
                reason=serializer.validated_data['reason'],
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)

        return Response(self.get_serializer(voided).data)


class InvoiceViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    Gestión de Facturas con Impuestos asociadas a Órdenes de Pago.
    Permite editar fiscal_invoice_number y fiscal_control_number.
    """
    queryset = (
        Invoice.objects.select_related('tenant', 'currency', 'created_by', 'voided_by', 'company')
        .prefetch_related('tax_lines', 'tax_lines__tax', 'payment_orders')
        .all()
    )
    serializer_class = InvoiceSerializer
    permission_classes = [IsCompanyStaffOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['tenant', 'currency', 'status', 'issue_date']
    search_fields = [
        'internal_number', 'fiscal_invoice_number', 'fiscal_control_number',
        'tenant__business_name', 'tenant__tax_id'
    ]
    ordering = ['-issue_date', '-internal_number']

    @action(detail=False, methods=['post'], url_path='generate-from-orders')
    def generate_from_orders(self, request):
        """
        Emite una factura con impuestos consolidando una o varias Órdenes de Pago existentes.
        """
        serializer = InvoiceCreateFromOrdersSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        company = self.get_company()

        orders = list(
            PaymentOrder.objects.filter(company=company, id__in=data['payment_order_ids'])
        )
        taxes = list(
            Tax.objects.filter(company=company, id__in=data.get('tax_ids', []), is_active=True)
        )

        try:
            invoice = InvoiceService.generate_invoice_for_payment_orders(
                company=company,
                tenant=data['tenant'],
                payment_orders=orders,
                taxes=taxes,
                fiscal_invoice_number=data.get('fiscal_invoice_number'),
                fiscal_control_number=data.get('fiscal_control_number'),
                issue_date=data.get('issue_date'),
                notes=data.get('notes'),
                user=request.user,
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)

        return Response(self.get_serializer(invoice).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='void', permission_classes=[IsCompanySupervisorOrAdmin])
    def void(self, request, pk=None):
        invoice = self.get_object()
        serializer = VoidReasonSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            voided = InvoiceService.void_invoice(
                invoice=invoice,
                user=request.user,
                reason=serializer.validated_data['reason'],
            )
        except DjangoValidationError as exc:
            raise DRFValidationError(exc.messages)

        return Response(self.get_serializer(voided).data)