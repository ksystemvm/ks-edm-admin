from datetime import date
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.companies.models import Company, Currency
from apps.register.models import Provider
from apps.billing.models import PaymentOrder, PaymentOrderStatus
from apps.billing.services import PaymentService, round_money
from apps.expenses.models import (
    Expense,
    ExpenseCategory,
    ExpenseDocumentType,
    ExpensePayment,
    ExpensePaymentAllocation,
    ExpensePaymentLine,
    ExpensePaymentStatus,
    ExpenseStatus,
    MaintenanceOrder,
    MaintenanceStatus,
)


class MaintenanceService:
    @staticmethod
    @transaction.atomic
    def complete_order(
        *,
        order: MaintenanceOrder,
        completed_date: date | None = None,
        completion_notes: str | None = None,
    ) -> MaintenanceOrder:
        if order.status in [MaintenanceStatus.COMPLETED, MaintenanceStatus.CANCELLED]:
            raise ValidationError("Solo se pueden completar órdenes abiertas o en ejecución.")

        order.status = MaintenanceStatus.COMPLETED
        order.completed_date = completed_date or timezone.now().date()
        if completion_notes:
            order.completion_notes = completion_notes
        order.save(update_fields=['status', 'completed_date', 'completion_notes', 'updated_at'])
        return order

    @staticmethod
    @transaction.atomic
    def convert_to_expense(
        *,
        order: MaintenanceOrder,
        category: ExpenseCategory,
        currency: Currency,
        subtotal_amount: Decimal,
        tax_amount: Decimal = Decimal('0.00'),
        document_type: str = ExpenseDocumentType.INVOICE,
        supplier_invoice_number: str | None = None,
        supplier_control_number: str | None = None,
        issue_date: date | None = None,
        due_date: date | None = None,
        user=None,
    ) -> Expense:
        """
        Genera un registro de Gasto / Cuenta por Pagar vinculado a una Orden de Mantenimiento.
        """
        if order.status == MaintenanceStatus.CANCELLED:
            raise ValidationError("No se puede generar un gasto de una orden de mantenimiento cancelada.")

        eff_date = issue_date or order.completed_date or timezone.now().date()
        expense = Expense.objects.create(
            company=order.company,
            period=eff_date.strftime('%Y-%m'),
            category=category,
            provider=order.provider,
            building=order.building,
            property_unit=order.property_unit,
            maintenance_order=order,
            document_type=document_type,
            supplier_invoice_number=supplier_invoice_number,
            supplier_control_number=supplier_control_number,
            issue_date=eff_date,
            due_date=due_date,
            currency=currency,
            subtotal_amount=subtotal_amount,
            tax_amount=tax_amount,
            total_amount=subtotal_amount + tax_amount,
            description=f"{order.order_number}: {order.title}",
            created_by=user,
        )
        return expense


class ExpenseService:
    @staticmethod
    @transaction.atomic
    def void_expense(*, expense: Expense, user, reason: str) -> Expense:
        if expense.status == ExpenseStatus.VOIDED:
            raise ValidationError("Este gasto ya se encuentra anulado.")
        if expense.paid_amount > Decimal('0.00'):
            raise ValidationError(
                "No se puede anular un gasto con pagos aplicados. Anule primero los comprobantes de egreso."
            )
        if not reason or not reason.strip():
            raise ValidationError("Debe indicar el motivo de anulación del gasto.")

        expense.status = ExpenseStatus.VOIDED
        expense.voided_by = user
        expense.voided_at = timezone.now()
        expense.void_reason = reason.strip()
        expense.save(update_fields=['status', 'voided_by', 'voided_at', 'void_reason', 'updated_at'])
        return expense

    @staticmethod
    def get_summary_by_category(
        *,
        company: Company,
        period: str | None = None,
        building_id: int | None = None,
    ) -> list[dict]:
        qs = Expense.objects.filter(company=company).exclude(status=ExpenseStatus.VOIDED)
        if period:
            qs = qs.filter(period=period)
        if building_id:
            qs = qs.filter(building_id=building_id)

        rows = (
            qs.values('category__id', 'category__name', 'currency__code', 'currency__symbol')
            .annotate(
                total_subtotal=Coalesce(Sum('subtotal_amount'), Decimal('0.00')),
                total_tax=Coalesce(Sum('tax_amount'), Decimal('0.00')),
                total_billed=Coalesce(Sum('total_amount'), Decimal('0.00')),
                total_paid=Coalesce(Sum('paid_amount'), Decimal('0.00')),
            )
            .order_by('category__name', 'currency__code')
        )

        result = []
        for r in rows:
            pending = max(Decimal('0.00'), r['total_billed'] - r['total_paid'])
            result.append({
                'category_id': r['category__id'],
                'category_name': r['category__name'],
                'currency_code': r['currency__code'],
                'currency_symbol': r['currency__symbol'],
                'total_subtotal': r['total_subtotal'],
                'total_tax': r['total_tax'],
                'total_billed': r['total_billed'],
                'total_paid': r['total_paid'],
                'pending_balance': pending,
            })
        return result

    @staticmethod
    def get_net_cash_flow(*, company: Company, period: str | None = None) -> list[dict]:
        """
        Calcula el flujo de caja real comparando Ingresos Cobrados (apps.billing)
        vs. Egresos Pagados (apps.expenses) agrupados por moneda.
        """
        incomes_qs = PaymentOrder.objects.filter(
            company=company, status=PaymentOrderStatus.CONFIRMED
        )
        expenses_qs = ExpensePayment.objects.filter(
            company=company, status=ExpensePaymentStatus.CONFIRMED
        )

        if period:
            try:
                year_str, month_str = period.split('-')
                year, month = int(year_str), int(month_str)
            except Exception:
                raise ValidationError("Formato de período inválido. Use AAAA-MM (ej. 2026-11).")

            incomes_qs = incomes_qs.filter(payment_date__year=year, payment_date__month=month)
            expenses_qs = expenses_qs.filter(payment_date__year=year, payment_date__month=month)

        incomes_by_curr = {
            row['currency__code']: row['total']
            for row in incomes_qs.values('currency__code').annotate(
                total=Coalesce(Sum('total_amount'), Decimal('0.00'))
            )
        }
        expenses_by_curr = {
            row['currency__code']: row['total']
            for row in expenses_qs.values('currency__code').annotate(
                total=Coalesce(Sum('total_amount'), Decimal('0.00'))
            )
        }

        all_codes = sorted(set(incomes_by_curr.keys()) | set(expenses_by_curr.keys()))
        cash_flow = []
        for code in all_codes:
            inc = incomes_by_curr.get(code, Decimal('0.00'))
            exp = expenses_by_curr.get(code, Decimal('0.00'))
            cash_flow.append({
                'period': period or 'ACUMULADO',
                'currency_code': code,
                'total_income_collected': inc,
                'total_expenses_paid': exp,
                'net_cash_flow': inc - exp,
            })
        return cash_flow


class ExpensePaymentService:
    @classmethod
    @transaction.atomic
    def register_payment(
        cls,
        *,
        company: Company,
        currency: Currency,
        lines_data: list[dict],
        provider: Provider | None = None,
        expense_ids: list[int] | None = None,
        payment_date: date | None = None,
        notes: str | None = None,
        user=None,
    ) -> ExpensePayment:
        """
        Registra un Comprobante de Egreso multimoneda y amortiza:
        - Los gastos específicos indicados en 'expense_ids', o
        - Las deudas pendientes del 'provider' ordenadas desde la más antigua a la más reciente.
        """
        if not lines_data:
            raise ValidationError("Debe indicar al menos una forma de pago y monto desembolsado.")
        if not provider and not expense_ids:
            raise ValidationError("Debe indicar un proveedor o seleccionar al menos un gasto a pagar.")

        pay_date = payment_date or timezone.now().date()
        total_disbursed = Decimal('0.00')
        prepared_lines = []

        for item in lines_data:
            method = item['payment_method']
            line_currency = item['currency']
            amount_paid = Decimal(str(item['amount_paid']))
            if amount_paid <= Decimal('0.00'):
                raise ValidationError("El monto pagado debe ser mayor a cero.")

            if method.currency_id and method.currency_id != line_currency.id:
                raise ValidationError(
                    f"La forma de pago '{method.name}' solo admite la moneda {method.currency.code}."
                )

            rate = PaymentService.resolve_exchange_rate(
                company=company,
                from_currency=line_currency,
                to_currency=currency,
                payment_date=pay_date,
                custom_rate=item.get('exchange_rate'),
            )
            equivalent = round_money(amount_paid * rate)
            total_disbursed += equivalent

            prepared_lines.append({
                'payment_method': method,
                'currency': line_currency,
                'amount_paid': amount_paid,
                'exchange_rate': rate,
                'equivalent_amount': equivalent,
                'reference_number': item.get('reference_number'),
            })

        # Seleccionar gastos pendientes a amortizar
        expenses_qs = (
            Expense.objects.select_for_update()
            .filter(
                company=company,
                currency=currency,
                status__in=[ExpenseStatus.PENDING, ExpenseStatus.PARTIAL, ExpenseStatus.OVERDUE],
            )
            .order_by('issue_date', 'expense_number')
        )

        if expense_ids:
            expenses_qs = expenses_qs.filter(id__in=expense_ids)
            if not expenses_qs.exists():
                raise ValidationError(
                    "Los gastos seleccionados no existen, ya están pagados o no coinciden con la moneda del egreso."
                )
            if not provider:
                first_exp = expenses_qs.first()
                provider = first_exp.provider
        else:
            expenses_qs = expenses_qs.filter(provider=provider)

        expense_payment = ExpensePayment.objects.create(
            company=company,
            provider=provider,
            payment_date=pay_date,
            currency=currency,
            total_amount=total_disbursed,
            notes=notes,
            registered_by=user,
        )

        for pl in prepared_lines:
            ExpensePaymentLine.objects.create(
                company=company,
                expense_payment=expense_payment,
                **pl,
            )

        remaining = total_disbursed
        allocated_total = Decimal('0.00')

        for exp in expenses_qs:
            if remaining <= Decimal('0.00'):
                break
            if provider and exp.provider_id and exp.provider_id != provider.id:
                raise ValidationError(
                    f"El gasto {exp.expense_number} pertenece a otro proveedor."
                )

            due = exp.pending_amount
            apply_now = min(remaining, due)
            if apply_now > Decimal('0.00'):
                exp.paid_amount += apply_now
                exp.refresh_status(save=False)
                exp.save(update_fields=['paid_amount', 'status', 'updated_at'])

                ExpensePaymentAllocation.objects.create(
                    company=company,
                    expense_payment=expense_payment,
                    expense=exp,
                    amount_applied=apply_now,
                )
                remaining -= apply_now
                allocated_total += apply_now

        if allocated_total <= Decimal('0.00'):
            raise ValidationError("El proveedor no posee gastos pendientes en la moneda seleccionada.")

        expense_payment.allocated_amount = allocated_total
        expense_payment.save(update_fields=['allocated_amount', 'updated_at'])
        return expense_payment

    @staticmethod
    @transaction.atomic
    def void_payment(*, expense_payment: ExpensePayment, user, reason: str) -> ExpensePayment:
        if expense_payment.status == ExpensePaymentStatus.VOIDED:
            raise ValidationError("Este comprobante de egreso ya se encuentra anulado.")
        if not reason or not reason.strip():
            raise ValidationError("Debe indicar el motivo de anulación del comprobante de egreso.")

        for alloc in expense_payment.allocations.select_related('expense').all():
            exp = alloc.expense
            exp.paid_amount = max(Decimal('0.00'), exp.paid_amount - alloc.amount_applied)
            exp.refresh_status(save=False)
            exp.save(update_fields=['paid_amount', 'status', 'updated_at'])

        expense_payment.status = ExpensePaymentStatus.VOIDED
        expense_payment.voided_by = user
        expense_payment.voided_at = timezone.now()
        expense_payment.void_reason = reason.strip()
        expense_payment.save(update_fields=[
            'status', 'voided_by', 'voided_at', 'void_reason', 'updated_at'
        ])
        return expense_payment