import pytest
from decimal import Decimal
from django.utils import timezone
from apps.billing.models import Invoice, Payment
from apps.billing.services import BillingService
from apps.contracts.models import Contract
from apps.register.models import Person, Tenant
from apps.building.models import Building, Floor, Property


@pytest.fixture
def setup_invoice(db, company_a, base_currency):
    """Fixture auxiliar para construir un escenario completo de factura pendiente."""
    person = Person.objects.create(
        company=company_a,
        first_name="Carlos",
        last_name="Mendoza",
        personal_id="V-12345678"
    )
    tenant = Tenant.objects.create(
        company=company_a,
        legal_representative=person,
        business_name="Tienda Comercial C.A.",
        tax_id="J-11111111-0",
        fiscal_address="Centro Comercial Local 1"
    )
    building = Building.objects.create(
        company=company_a,
        name="Centro Plaza",
        code="CP-01",
        address="Av. Bolivar"
    )
    floor = Floor.objects.create(building=building, number=1, name="Piso 1")
    prop = Property.objects.create(
        floor=floor,
        code="L-101",
        area_sqm=Decimal("50.00")
    )
    contract = Contract.objects.create(
        company=company_a,
        tenant=tenant,
        properties=prop,
        contract_number="CTR-TEST-001",
        currency=base_currency,
        start_date="2026-01-01",
        end_date="2026-12-31",
        rent_amount=Decimal("1000.00")
    )
    invoice = Invoice.objects.create(
        company=company_a,
        contract=contract,
        invoice_number="INV-TEST-001",
        issue_date="2026-10-01",
        due_date="2026-10-15",
        currency=base_currency,
        total_amount=Decimal("1000.00"),
        balance_due=Decimal("1000.00"),
        status=Invoice.InvoiceStatus.PENDING
    )
    return invoice


@pytest.mark.django_db
class TestBillingLogic:
    """Pruebas unitarias para las reglas de negocio financieras de facturación."""

    def test_partial_payment_updates_balance(self, setup_invoice, base_currency):
        """Valida que un pago parcial reduzca el saldo y cambie el estado a PARTIALLY_PAID."""
        invoice = setup_invoice
        payment = Payment.objects.create(
            invoice=invoice,
            payment_method=Payment.PaymentMethod.BANK_TRANSFER,
            amount_paid=Decimal("400.00"),
            currency=base_currency,
            payment_date=timezone.now().date(),
            is_verified=True
        )

        BillingService.apply_payment_to_invoice(payment)
        invoice.refresh_from_db()

        assert invoice.balance_due == Decimal("600.00")
        assert invoice.status == Invoice.InvoiceStatus.PARTIALLY_PAID

    def test_full_payment_clears_balance(self, setup_invoice, base_currency):
        """Valida que un pago total ponga el saldo en cero y marque la factura como PAID."""
        invoice = setup_invoice
        payment = Payment.objects.create(
            invoice=invoice,
            payment_method=Payment.PaymentMethod.BANK_TRANSFER,
            amount_paid=Decimal("1000.00"),
            currency=base_currency,
            payment_date=timezone.now().date(),
            is_verified=True
        )

        BillingService.apply_payment_to_invoice(payment)
        invoice.refresh_from_db()

        assert invoice.balance_due == Decimal("0.00")
        assert invoice.status == Invoice.InvoiceStatus.PAID

    def test_unverified_payment_does_not_affect_balance(self, setup_invoice, base_currency):
        """Garantiza que un pago sin verificar por administración no descuente el saldo."""
        invoice = setup_invoice
        payment = Payment.objects.create(
            invoice=invoice,
            payment_method=Payment.PaymentMethod.CASH,
            amount_paid=Decimal("500.00"),
            currency=base_currency,
            payment_date=timezone.now().date(),
            is_verified=False
        )

        BillingService.apply_payment_to_invoice(payment)
        invoice.refresh_from_db()

        assert invoice.balance_due == Decimal("1000.00")
        assert invoice.status == Invoice.InvoiceStatus.PENDING