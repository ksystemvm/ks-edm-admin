from datetime import date
from decimal import Decimal
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.building.models import Property, PropertyStatus
from apps.billing.models import (
    BillingCharge,
    ChargeStatus,
    PaymentOrder,
    PaymentOrderStatus,
)
from apps.expenses.models import (
    Expense,
    ExpensePayment,
    ExpensePaymentStatus,
    ExpenseStatus,
    MaintenanceOrder,
    MaintenanceStatus,
)


class FinancialAnalyticsService:
    @staticmethod
    def get_dashboard_kpis(
        *,
        company,
        period: str | None = None,
        building_id: int | None = None,
    ) -> dict:
        """
        Consolida KPIs ejecutivos de ocupación inmobiliaria, cobranza, egresos y mantenimiento.
        """
        target_period = period or timezone.now().strftime('%Y-%m')
        year_str, month_str = target_period.split('-')
        year, month = int(year_str), int(month_str)

        # 1. Indicadores de Ocupación Inmobiliaria
        props_qs = Property.objects.filter(company=company, is_active=True)
        if building_id:
            props_qs = props_qs.filter(floor__building_id=building_id)

        occ_stats = props_qs.aggregate(
            total_units=Count('id'),
            rented_units=Count('id', filter=Q(status=PropertyStatus.RENTED)),
            available_units=Count('id', filter=Q(status=PropertyStatus.AVAILABLE)),
            total_area_sqm=Coalesce(Sum('area_sqm'), Decimal('0.00')),
            rented_area_sqm=Coalesce(Sum('area_sqm', filter=Q(status=PropertyStatus.RENTED)), Decimal('0.00')),
        )
        total_units = occ_stats['total_units'] or 0
        occupancy_rate = (
            round((occ_stats['rented_units'] / total_units) * 100, 2)
            if total_units > 0 else 0.0
        )

        # 2. Facturación / Cargos del Período vs Recaudación
        charges_qs = BillingCharge.objects.filter(
            company=company,
            period=target_period,
        ).exclude(status=ChargeStatus.CANCELLED)
        if building_id:
            charges_qs = charges_qs.filter(contract__property_unit__floor__building_id=building_id)

        billing_by_currency = {}
        for row in charges_qs.values('currency__code').annotate(
            billed_base=Coalesce(Sum('base_amount'), Decimal('0.00')),
            billed_late_fee=Coalesce(Sum('late_fee_amount'), Decimal('0.00')),
            collected_principal=Coalesce(Sum('principal_paid'), Decimal('0.00')),
            collected_late_fee=Coalesce(Sum('late_fee_paid'), Decimal('0.00')),
        ):
            code = row['currency__code']
            total_billed = row['billed_base'] + row['billed_late_fee']
            total_collected = row['collected_principal'] + row['collected_late_fee']
            billing_by_currency[code] = {
                'total_billed': total_billed,
                'total_collected': total_collected,
                'pending_amount': max(Decimal('0.00'), total_billed - total_collected),
            }

        # 3. Órdenes de Mantenimiento Activas
        maint_qs = MaintenanceOrder.objects.filter(
            company=company,
            status__in=[MaintenanceStatus.OPEN, MaintenanceStatus.IN_PROGRESS],
        )
        if building_id:
            maint_qs = maint_qs.filter(building_id=building_id)

        maint_stats = maint_qs.aggregate(
            open_orders=Count('id', filter=Q(status=MaintenanceStatus.OPEN)),
            in_progress_orders=Count('id', filter=Q(status=MaintenanceStatus.IN_PROGRESS)),
        )

        # 4. Flujo de Caja Real del Mes (Ingresos Confirmados vs Egresos Confirmados)
        incomes_qs = PaymentOrder.objects.filter(
            company=company,
            status=PaymentOrderStatus.CONFIRMED,
            payment_date__year=year,
            payment_date__month=month,
        )
        if building_id:
            incomes_qs = incomes_qs.filter(
                allocations__charge__contract__property_unit__floor__building_id=building_id
            ).distinct()

        expenses_qs = ExpensePayment.objects.filter(
            company=company,
            status=ExpensePaymentStatus.CONFIRMED,
            payment_date__year=year,
            payment_date__month=month,
        )
        if building_id:
            expenses_qs = expenses_qs.filter(allocations__expense__building_id=building_id).distinct()

        inc_map = {
            r['currency__code']: r['total']
            for r in incomes_qs.values('currency__code').annotate(
                total=Coalesce(Sum('total_amount'), Decimal('0.00'))
            )
        }
        exp_map = {
            r['currency__code']: r['total']
            for r in expenses_qs.values('currency__code').annotate(
                total=Coalesce(Sum('total_amount'), Decimal('0.00'))
            )
        }

        cash_flow_by_currency = {}
        for code in sorted(set(inc_map.keys()) | set(exp_map.keys())):
            inc = inc_map.get(code, Decimal('0.00'))
            exp = exp_map.get(code, Decimal('0.00'))
            cash_flow_by_currency[code] = {
                'collected_income': inc,
                'paid_expenses': exp,
                'net_cash_flow': inc - exp,
            }

        return {
            'period': target_period,
            'occupancy': {
                **occ_stats,
                'occupancy_rate_pct': occupancy_rate,
            },
            'period_billing_by_currency': billing_by_currency,
            'maintenance': maint_stats,
            'cash_flow_by_currency': cash_flow_by_currency,
        }

    @staticmethod
    def get_receivables_aging(
        *,
        company,
        as_of_date: date | None = None,
        building_id: int | None = None,
    ) -> dict:
        """
        Reporte de Antigüedad de Saldos / Cartera Vencida (Aging) por inquilino y moneda,
        evaluando días transcurridos desde 'grace_deadline'.
        """
        ref_date = as_of_date or timezone.now().date()
        charges_qs = (
            BillingCharge.objects.select_related('tenant', 'currency', 'contract__property_unit')
            .filter(
                company=company,
                status__in=[ChargeStatus.PENDING, ChargeStatus.PARTIAL, ChargeStatus.OVERDUE],
            )
            .order_by('tenant__business_name', 'period')
        )
        if building_id:
            charges_qs = charges_qs.filter(contract__property_unit__floor__building_id=building_id)

        grouped = {}
        totals_summary = {}

        for ch in charges_qs:
            pending = ch.pending_amount
            if pending <= Decimal('0.00'):
                continue

            days_overdue = (ref_date - ch.grace_deadline).days
            if days_overdue <= 0:
                bucket = 'current'
            elif days_overdue <= 30:
                bucket = 'days_1_30'
            elif days_overdue <= 60:
                bucket = 'days_31_60'
            elif days_overdue <= 90:
                bucket = 'days_61_90'
            else:
                bucket = 'days_over_90'

            curr = ch.currency.code
            key = (ch.tenant_id, curr)
            if key not in grouped:
                grouped[key] = {
                    'tenant_id': ch.tenant_id,
                    'tenant_name': ch.tenant.business_name,
                    'tax_id': ch.tenant.tax_id,
                    'currency': curr,
                    'current': Decimal('0.00'),
                    'days_1_30': Decimal('0.00'),
                    'days_31_60': Decimal('0.00'),
                    'days_61_90': Decimal('0.00'),
                    'days_over_90': Decimal('0.00'),
                    'total_pending': Decimal('0.00'),
                }

            grouped[key][bucket] += pending
            grouped[key]['total_pending'] += pending

            totals_summary.setdefault(curr, {
                'current': Decimal('0.00'),
                'days_1_30': Decimal('0.00'),
                'days_31_60': Decimal('0.00'),
                'days_61_90': Decimal('0.00'),
                'days_over_90': Decimal('0.00'),
                'total_pending': Decimal('0.00'),
            })
            totals_summary[curr][bucket] += pending
            totals_summary[curr]['total_pending'] += pending

        return {
            'as_of_date': str(ref_date),
            'totals_by_currency': totals_summary,
            'tenants': list(grouped.values()),
        }

    @staticmethod
    def get_income_statement(
        *,
        company,
        period_from: str | None = None,
        period_to: str | None = None,
        building_id: int | None = None,
    ) -> dict:
        """
        Estado de Resultados Operativo: consolida ingresos devengados/cobrados por concepto
        frente a egresos registrados por categoría operativa.
        """
        charges_qs = BillingCharge.objects.filter(company=company).exclude(
            status__in=[ChargeStatus.CANCELLED, ChargeStatus.WAIVED]
        )
        expenses_qs = Expense.objects.filter(company=company).exclude(status=ExpenseStatus.VOIDED)

        if period_from:
            charges_qs = charges_qs.filter(period__gte=period_from)
            expenses_qs = expenses_qs.filter(period__gte=period_from)
        if period_to:
            charges_qs = charges_qs.filter(period__lte=period_to)
            expenses_qs = expenses_qs.filter(period__lte=period_to)
        if building_id:
            charges_qs = charges_qs.filter(contract__property_unit__floor__building_id=building_id)
            expenses_qs = expenses_qs.filter(building_id=building_id)

        income_breakdown = list(
            charges_qs.values('concept', 'currency__code').annotate(
                charged_total=Coalesce(Sum('base_amount'), Decimal('0.00')) + Coalesce(Sum('late_fee_amount'), Decimal('0.00')),
                collected_total=Coalesce(Sum('principal_paid'), Decimal('0.00')) + Coalesce(Sum('late_fee_paid'), Decimal('0.00')),
            ).order_by('currency__code', 'concept')
        )

        expense_breakdown = list(
            expenses_qs.values('category__id', 'category__name', 'currency__code').annotate(
                incurred_total=Coalesce(Sum('total_amount'), Decimal('0.00')),
                paid_total=Coalesce(Sum('paid_amount'), Decimal('0.00')),
            ).order_by('currency__code', 'category__name')
        )

        return {
            'period_from': period_from or 'INICIO',
            'period_to': period_to or 'ACTUAL',
            'building_id': building_id,
            'income_by_concept': income_breakdown,
            'expenses_by_category': expense_breakdown,
        }