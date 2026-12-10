import calendar
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Sum, F, Q, DecimalField, ExpressionWrapper
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.building.models import PriceType
from apps.companies.models import Company, Currency, ExchangeRate
from apps.contracts.models import Contract, ContractFee, ContractStatus
from apps.register.models import PersonTypes, Tenant
from apps.billing.models import (
    BillingCharge,
    BillingConfiguration,
    ChargeStatus,
    Invoice,
    InvoiceStatus,
    InvoiceTax,
    PaymentAllocation,
    PaymentOrder,
    PaymentOrderLine,
    PaymentOrderStatus,
    Tax,
    TenantCredit,
)


def round_money(value: Decimal) -> Decimal:
    return value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


class BillingConfigurationService:
    @staticmethod
    def get_or_create_config(company: Company) -> BillingConfiguration:
        config, _ = BillingConfiguration.objects.get_or_create(
            company=company,
            defaults={'grace_days': 6, 'default_late_fee_percentage': Decimal('0.00')}
        )
        return config


class BillingChargeService:
    # Conceptos sujetos al cálculo de mora (Canon Base + Mantenimiento/Servicios)
    LATE_FEE_ELIGIBLE_CONCEPTS = {
        PriceType.RENT,
        PriceType.MAINTENANCE,
    }

    @staticmethod
    def parse_period_dates(period: str, grace_days: int = 6) -> tuple[date, date, date]:
        """
        Convierte '2026-11' en (primer_dia_mes, ultimo_dia_mes, fecha_limite_sin_mora).
        """
        try:
            year_str, month_str = period.split('-')
            year, month = int(year_str), int(month_str)
            first_day = date(year, month, 1)
            last_day_num = calendar.monthrange(year, month)[1]
            last_day = date(year, month, last_day_num)
            grace_deadline = first_day + timedelta(days=grace_days)
            return first_day, last_day, grace_deadline
        except Exception:
            raise ValidationError("Formato de período inválido. Use AAAA-MM (ej. 2026-11).")

    @classmethod
    @transaction.atomic
    def generate_monthly_charges(
        cls,
        *,
        company: Company,
        period: str,
        tenant: Tenant | None = None,
    ) -> dict:
        """
        Genera los cargos mensuales de cada responsabilidad de pago (ContractFee)
        para todos los contratos activos (o de un inquilino puntual) en el período indicado.
        """
        config = BillingConfigurationService.get_or_create_config(company)
        period_start, period_end, grace_deadline = cls.parse_period_dates(period, config.grace_days)

        contracts_qs = (
            Contract.objects.select_related('tenant', 'tenant__legal_representative', 'property_unit')
            .prefetch_related('fees', 'fees__currency')
            .filter(
                company=company,
                status=ContractStatus.ACTIVE,
                tenant__is_active=True,
                start_date__lte=period_end,
                end_date__gte=period_start,
            )
        )
        if tenant:
            contracts_qs = contracts_qs.filter(tenant=tenant)

        created_count = 0
        skipped_count = 0
        exempt_count = 0

        for contract in contracts_qs:
            # Si el representante legal es Propietario y no tiene tarifas cargadas (>0), se omite
            is_owner = (
                contract.tenant.legal_representative.person_type == PersonTypes.OWNER
            )

            for fee in contract.fees.all():
                # El porcentaje de mora no es un cargo fijo mensual; se calcula al vencer días de gracia
                if fee.concept == PriceType.LATE_FEE or fee.is_percentage:
                    continue

                if fee.amount <= Decimal('0.00'):
                    if is_owner:
                        exempt_count += 1
                    continue

                _, created = BillingCharge.objects.get_or_create(
                    company=company,
                    contract=contract,
                    period=period,
                    concept=fee.concept,
                    defaults={
                        'tenant': contract.tenant,
                        'currency': fee.currency,
                        'base_amount': fee.amount,
                        'issue_date': period_start,
                        'grace_deadline': grace_deadline,
                        'status': ChargeStatus.PENDING,
                    }
                )
                if created:
                    created_count += 1
                else:
                    skipped_count += 1

        return {
            'period': period,
            'charges_created': created_count,
            'charges_already_existed': skipped_count,
            'exempt_skipped': exempt_count,
        }

    @classmethod
    @transaction.atomic
    def apply_overdue_late_fees(
        cls,
        *,
        company: Company,
        reference_date: date | None = None,
    ) -> dict:
        """
        Aplica el interés de mora cuando han transcurrido más de 6 días (grace_days)
        sobre el saldo pendiente de Canon Base + Mantenimiento/Servicios.
        """
        today = reference_date or timezone.now().date()
        config = BillingConfigurationService.get_or_create_config(company)

        # Buscar cargos vencidos (pasados los 6 días de gracia) sin mora aplicada aún
        overdue_charges = (
            BillingCharge.objects.select_related('contract', 'currency', 'tenant')
            .filter(
                company=company,
                grace_deadline__lt=today,
                late_fee_applied=False,
                status__in=[ChargeStatus.PENDING, ChargeStatus.PARTIAL, ChargeStatus.OVERDUE],
            )
            .exclude(concept__in=[PriceType.LATE_FEE, PriceType.SECURITY_DEPOSIT])
        )

        # Precargar porcentajes de mora configurados en cada contrato
        contract_ids = set(overdue_charges.values_list('contract_id', flat=True))
        contract_late_rates = dict(
            ContractFee.objects.filter(
                company=company,
                contract_id__in=contract_ids,
                concept=PriceType.LATE_FEE,
            ).values_list('contract_id', 'amount')
        )

        updated_charges = 0
        total_late_fee_generated = Decimal('0.00')

        for charge in overdue_charges:
            pending_base = charge.pending_principal
            if pending_base <= Decimal('0.00'):
                continue

            rate = contract_late_rates.get(charge.contract_id, config.default_late_fee_percentage)
            if rate <= Decimal('0.00'):
                continue

            mora = round_money(pending_base * (rate / Decimal('100.00')))
            if mora > Decimal('0.00'):
                charge.late_fee_amount += mora
                charge.late_fee_applied = True
                charge.late_fee_applied_at = timezone.now()
                charge.status = ChargeStatus.OVERDUE
                charge.save(update_fields=[
                    'late_fee_amount',
                    'late_fee_applied',
                    'late_fee_applied_at',
                    'status',
                    'updated_at',
                ])
                updated_charges += 1
                total_late_fee_generated += mora

        return {
            'reference_date': str(today),
            'grace_days_used': config.grace_days,
            'charges_penalized': updated_charges,
            'total_late_fee_added': str(total_late_fee_generated),
        }

    @staticmethod
    def get_global_accumulated_by_responsibility(
        *,
        company: Company,
        period: str | None = None,
        tenant_id: int | None = None,
    ) -> list[dict]:
        """
        Administra y consolida los montos globales acumulados por cada responsabilidad de pago
        (Canon Base, Mantenimiento, Vigilancia, etc.) y moneda.
        """
        qs = BillingCharge.objects.filter(company=company).exclude(status=ChargeStatus.CANCELLED)
        if period:
            qs = qs.filter(period=period)
        if tenant_id:
            qs = qs.filter(tenant_id=tenant_id)

        rows = (
            qs.values('concept', 'currency__id', 'currency__code', 'currency__symbol')
            .annotate(
                total_base_charged=Coalesce(Sum('base_amount'), Decimal('0.00')),
                total_late_fee=Coalesce(Sum('late_fee_amount'), Decimal('0.00')),
                total_principal_paid=Coalesce(Sum('principal_paid'), Decimal('0.00')),
                total_late_fee_paid=Coalesce(Sum('late_fee_paid'), Decimal('0.00')),
            )
            .order_by('concept', 'currency__code')
        )

        concept_labels = dict(PriceType.choices)
        summary = []
        for r in rows:
            total_billed = r['total_base_charged'] + r['total_late_fee']
            total_collected = r['total_principal_paid'] + r['total_late_fee_paid']
            pending_balance = max(Decimal('0.00'), total_billed - total_collected)

            summary.append({
                'concept': r['concept'],
                'concept_display': concept_labels.get(r['concept'], r['concept']),
                'currency_id': r['currency__id'],
                'currency_code': r['currency__code'],
                'currency_symbol': r['currency__symbol'],
                'total_base_charged': r['total_base_charged'],
                'total_late_fee': r['total_late_fee'],
                'total_billed': total_billed,
                'total_collected': total_collected,
                'pending_balance': pending_balance,
            })
        return summary


class PaymentService:
    @staticmethod
    def resolve_exchange_rate(
        company: Company,
        from_currency: Currency,
        to_currency: Currency,
        payment_date: date,
        custom_rate: Decimal | None = None,
    ) -> Decimal:
        """
        Obtiene la tasa de cambio entre monedas para la fecha de pago.
        """
        if from_currency.id == to_currency.id:
            return Decimal('1.000000')

        if custom_rate and custom_rate > Decimal('0.00'):
            return custom_rate

        direct = (
            ExchangeRate.objects.filter(
                company=company,
                from_currency=from_currency,
                to_currency=to_currency,
                date__lte=payment_date,
            )
            .order_by('-date')
            .first()
        )
        if direct:
            return direct.rate

        inverse = (
            ExchangeRate.objects.filter(
                company=company,
                from_currency=to_currency,
                to_currency=from_currency,
                date__lte=payment_date,
            )
            .order_by('-date')
            .first()
        )
        if inverse and inverse.rate > Decimal('0.00'):
            return (Decimal('1.000000') / inverse.rate).quantize(Decimal('0.000001'))

        raise ValidationError(
            f"No existe tasa de cambio registrada entre {from_currency.code} y {to_currency.code} "
            f"para la fecha {payment_date}."
        )

    @staticmethod
    def analyze_tenant_debts(
        *,
        company: Company,
        tenant: Tenant,
        target_concept: str | None = None,
        currency: Currency | None = None,
    ) -> dict:
        """
        Analiza todas las deudas pendientes de un inquilino ordenadas desde el período
        más antiguo al más reciente.
        """
        qs = (
            BillingCharge.objects.select_related('contract', 'contract__property_unit', 'currency')
            .filter(
                company=company,
                tenant=tenant,
                status__in=[ChargeStatus.PENDING, ChargeStatus.PARTIAL, ChargeStatus.OVERDUE],
            )
            .order_by('period', 'issue_date', 'concept')
        )
        if target_concept:
            qs = qs.filter(concept=target_concept)
        if currency:
            qs = qs.filter(currency=currency)

        debts = []
        totals_by_currency = {}

        for charge in qs:
            pending = charge.pending_amount
            if pending <= Decimal('0.00'):
                continue

            curr_code = charge.currency.code
            totals_by_currency.setdefault(curr_code, Decimal('0.00'))
            totals_by_currency[curr_code] += pending

            debts.append({
                'charge_id': charge.id,
                'period': charge.period,
                'contract_number': charge.contract.contract_number,
                'property_code': charge.contract.property_unit.code,
                'concept': charge.concept,
                'concept_display': charge.get_concept_display(),
                'currency': curr_code,
                'base_amount': charge.base_amount,
                'late_fee_amount': charge.late_fee_amount,
                'total_paid': charge.total_paid,
                'pending_principal': charge.pending_principal,
                'pending_late_fee': charge.pending_late_fee,
                'pending_amount': pending,
                'status': charge.status,
                'grace_deadline': charge.grace_deadline,
            })

        return {
            'tenant_id': tenant.id,
            'tenant_name': tenant.business_name,
            'target_concept': target_concept,
            'total_pending_by_currency': totals_by_currency,
            'oldest_debt_period': debts[0]['period'] if debts else None,
            'debts_ordered_oldest_first': debts,
        }

    @classmethod
    @transaction.atomic
    def register_payment(
        cls,
        *,
        company: Company,
        tenant: Tenant,
        currency: Currency,
        lines_data: list[dict],
        payment_date: date | None = None,
        target_concept: str | None = None,
        notes: str | None = None,
        requires_invoice: bool = False,
        tax_ids: list[int] | None = None,
        fiscal_invoice_number: str | None = None,
        fiscal_control_number: str | None = None,
        user=None,
    ) -> dict:
        """
        Registra una Orden de Pago (SIN IMPUESTO):
        1. Procesa una o varias líneas de formas de pago (moneda base y/o moneda cambiaria).
        2. Analiza las deudas del inquilino del período más antiguo al más reciente.
        3. Si 'target_concept' está definido, aplica abono parcial/total solo a esa responsabilidad;
           de lo contrario distribuye en cascada desde el período más antiguo.
        4. Si el cliente exige factura (requires_invoice=True), genera la Factura con impuestos.
        """
        if not lines_data:
            raise ValidationError("Debe indicar al menos una forma de pago y monto recibido.")

        pay_date = payment_date or timezone.now().date()
        total_order_amount = Decimal('0.00')
        prepared_lines = []

        for item in lines_data:
            method = item['payment_method']
            line_currency = item['currency']
            amount_received = Decimal(str(item['amount_received']))
            if amount_received <= Decimal('0.00'):
                raise ValidationError("El monto recibido debe ser mayor a cero.")

            if method.currency_id and method.currency_id != line_currency.id:
                raise ValidationError(
                    f"La forma de pago '{method.name}' solo admite la moneda {method.currency.code}."
                )

            rate = cls.resolve_exchange_rate(
                company=company,
                from_currency=line_currency,
                to_currency=currency,
                payment_date=pay_date,
                custom_rate=item.get('exchange_rate'),
            )
            equivalent = round_money(amount_received * rate)
            total_order_amount += equivalent

            prepared_lines.append({
                'payment_method': method,
                'currency': line_currency,
                'amount_received': amount_received,
                'exchange_rate': rate,
                'equivalent_amount': equivalent,
                'reference_number': item.get('reference_number'),
            })

        # 1. Crear la Orden de Pago (sin impuestos)
        payment_order = PaymentOrder.objects.create(
            company=company,
            tenant=tenant,
            payment_date=pay_date,
            currency=currency,
            total_amount=total_order_amount,
            target_concept=target_concept,
            notes=notes,
            registered_by=user,
        )

        for pl in prepared_lines:
            PaymentOrderLine.objects.create(
                company=company,
                payment_order=payment_order,
                **pl,
            )

        # 2. Obtener deudas pendientes ordenadas del período MÁS ANTIGUO al MÁS RECIENTE
        charges_qs = (
            BillingCharge.objects.select_for_update()
            .filter(
                company=company,
                tenant=tenant,
                currency=currency,
                status__in=[ChargeStatus.PENDING, ChargeStatus.PARTIAL, ChargeStatus.OVERDUE],
            )
            .order_by('period', 'issue_date', 'concept')
        )
        if target_concept:
            charges_qs = charges_qs.filter(concept=target_concept)

        remaining_to_allocate = total_order_amount
        allocated_total = Decimal('0.00')

        for charge in charges_qs:
            if remaining_to_allocate <= Decimal('0.00'):
                break

            # Primero se amortiza la mora pendiente del cargo más antiguo, luego el capital
            mora_due = charge.pending_late_fee
            mora_paid_now = min(remaining_to_allocate, mora_due)
            remaining_to_allocate -= mora_paid_now

            principal_due = charge.pending_principal
            principal_paid_now = min(remaining_to_allocate, principal_due)
            remaining_to_allocate -= principal_paid_now

            applied_now = mora_paid_now + principal_paid_now
            if applied_now > Decimal('0.00'):
                charge.late_fee_paid += mora_paid_now
                charge.principal_paid += principal_paid_now
                charge.refresh_status(save=False)
                charge.save(update_fields=[
                    'late_fee_paid', 'principal_paid', 'status', 'updated_at'
                ])

                PaymentAllocation.objects.create(
                    company=company,
                    payment_order=payment_order,
                    charge=charge,
                    principal_applied=principal_paid_now,
                    late_fee_applied=mora_paid_now,
                    total_applied=applied_now,
                )
                allocated_total += applied_now

        payment_order.allocated_amount = allocated_total
        payment_order.unallocated_amount = remaining_to_allocate
        payment_order.save(update_fields=['allocated_amount', 'unallocated_amount', 'updated_at'])

        # Si sobró dinero tras saldar todas las deudas evaluadas, registrar Saldo a Favor
        if remaining_to_allocate > Decimal('0.00'):
            TenantCredit.objects.create(
                company=company,
                tenant=tenant,
                currency=currency,
                source_payment_order=payment_order,
                available_amount=remaining_to_allocate,
            )

        # 3. Si el cliente exige factura, emitir Factura con impuestos
        invoice = None
        if requires_invoice:
            taxes = list(Tax.objects.filter(company=company, id__in=(tax_ids or []), is_active=True))
            invoice = InvoiceService.generate_invoice_for_payment_orders(
                company=company,
                tenant=tenant,
                payment_orders=[payment_order],
                taxes=taxes,
                fiscal_invoice_number=fiscal_invoice_number,
                fiscal_control_number=fiscal_control_number,
                issue_date=pay_date,
                user=user,
            )

        return {
            'payment_order': payment_order,
            'invoice': invoice,
        }

    @staticmethod
    @transaction.atomic
    def void_payment_order(*, payment_order: PaymentOrder, user, reason: str) -> PaymentOrder:
        """
        Anula una Orden de Pago, revierte sus aplicaciones sobre los cargos mensuales
        y restaura el saldo pendiente del inquilino.
        """
        if payment_order.status == PaymentOrderStatus.VOIDED:
            raise ValidationError("Esta orden de pago ya se encuentra anulada.")

        if payment_order.invoice and payment_order.invoice.status == InvoiceStatus.ISSUED:
            raise ValidationError(
                f"No se puede anular la orden porque está asociada a la factura activa "
                f"{payment_order.invoice.internal_number}. Anule primero la factura."
            )

        if not reason or not reason.strip():
            raise ValidationError("Debe indicar el motivo de anulación de la orden de pago.")

        for alloc in payment_order.allocations.select_related('charge').all():
            charge = alloc.charge
            charge.principal_paid = max(Decimal('0.00'), charge.principal_paid - alloc.principal_applied)
            charge.late_fee_paid = max(Decimal('0.00'), charge.late_fee_paid - alloc.late_fee_applied)
            charge.refresh_status(save=False)
            charge.save(update_fields=['principal_paid', 'late_fee_paid', 'status', 'updated_at'])

        # Eliminar crédito generado por esta orden si existía
        TenantCredit.objects.filter(source_payment_order=payment_order).delete()

        payment_order.status = PaymentOrderStatus.VOIDED
        payment_order.voided_by = user
        payment_order.voided_at = timezone.now()
        payment_order.void_reason = reason.strip()
        payment_order.save(update_fields=[
            'status', 'voided_by', 'voided_at', 'void_reason', 'updated_at'
        ])
        return payment_order


class InvoiceService:
    @staticmethod
    @transaction.atomic
    def generate_invoice_for_payment_orders(
        *,
        company: Company,
        tenant: Tenant,
        payment_orders: list[PaymentOrder],
        taxes: list[Tax] | None = None,
        fiscal_invoice_number: str | None = None,
        fiscal_control_number: str | None = None,
        issue_date: date | None = None,
        notes: str | None = None,
        user=None,
    ) -> Invoice:
        """
        Genera una Factura con impuestos asociada a una o varias Órdenes de Pago.
        - Genera correlativo interno INV-AAAA/MM/0001.
        - Si no se ingresan fiscal_invoice_number o fiscal_control_number, asigna internal_number.
        """
        if not payment_orders:
            raise ValidationError("Debe seleccionar al menos una orden de pago para facturar.")

        base_currency = payment_orders[0].currency
        subtotal = Decimal('0.00')

        for po in payment_orders:
            if po.tenant_id != tenant.id:
                raise ValidationError(
                    f"La orden {po.order_number} pertenece a otro inquilino."
                )
            if po.status == PaymentOrderStatus.VOIDED:
                raise ValidationError(
                    f"La orden {po.order_number} está anulada y no puede facturarse."
                )
            if po.invoice_id and po.invoice.status == InvoiceStatus.ISSUED:
                raise ValidationError(
                    f"La orden {po.order_number} ya está asociada a la factura {po.invoice.internal_number}."
                )
            if po.currency_id != base_currency.id:
                raise ValidationError(
                    "Todas las órdenes de pago agrupadas en una misma factura deben compartir moneda."
                )
            subtotal += po.total_amount

        invoice = Invoice(
            company=company,
            tenant=tenant,
            issue_date=issue_date or timezone.now().date(),
            currency=base_currency,
            subtotal_amount=subtotal,
            fiscal_invoice_number=(fiscal_invoice_number or '').strip(),
            fiscal_control_number=(fiscal_control_number or '').strip(),
            notes=notes,
            created_by=user,
        )
        invoice.save()

        total_tax = Decimal('0.00')
        for tax in (taxes or []):
            t_amount = round_money(subtotal * (tax.rate / Decimal('100.00')))
            InvoiceTax.objects.create(
                company=company,
                invoice=invoice,
                tax=tax,
                taxable_base=subtotal,
                rate_snapshot=tax.rate,
                tax_amount=t_amount,
            )
            total_tax += t_amount

        invoice.tax_amount = total_tax
        invoice.total_amount = subtotal + total_tax
        invoice.save(update_fields=['tax_amount', 'total_amount', 'updated_at'])

        # Asociar las órdenes de pago a la factura recién generada
        PaymentOrder.objects.filter(id__in=[po.id for po in payment_orders]).update(invoice=invoice)

        return invoice

    @staticmethod
    @transaction.atomic
    def void_invoice(*, invoice: Invoice, user, reason: str) -> Invoice:
        """
        Anula una factura y libera sus órdenes de pago asociadas (las órdenes siguen válidas sin factura).
        """
        if invoice.status == InvoiceStatus.VOIDED:
            raise ValidationError("La factura ya se encuentra anulada.")
        if not reason or not reason.strip():
            raise ValidationError("Debe indicar el motivo de anulación de la factura.")

        PaymentOrder.objects.filter(invoice=invoice).update(invoice=None)

        invoice.status = InvoiceStatus.VOIDED
        invoice.voided_by = user
        invoice.voided_at = timezone.now()
        invoice.void_reason = reason.strip()
        invoice.save(update_fields=['status', 'voided_by', 'voided_at', 'void_reason', 'updated_at'])
        return invoice