import pytest
from datetime import date
from decimal import Decimal
from django.core import mail
from apps.billing.models import Invoice
from apps.contracts.tasks import send_payment_reminders_task
from apps.contracts.models import Contract
from apps.register.models import Person, Tenant
from apps.building.models import Building, Floor, Property


@pytest.fixture
def setup_pending_invoice_data(db, company_a, base_currency):
    """Crea una factura pendiente con correo del arrendatario registrado."""
    person = Person.objects.create(
        company=company_a,
        first_name="Carlos",
        last_name="Silva",
        personal_id="V-22222222"
    )
    tenant = Tenant.objects.create(
        company=company_a,
        legal_representative=person,
        business_name="Comercial Silva S.A.",
        tax_id="J-55555555-0",
        email="cobranzas@comercialsilva.com",
        fiscal_address="Local 2"
    )
    building = Building.objects.create(company=company_a, name="Plaza Norte", code="PN-01", address="Av. Norte")
    floor = Floor.objects.create(building=building, number=1, name="Piso 1")
    prop = Property.objects.create(floor=floor, code="L-201", area_sqm=Decimal("60.00"))

    contract = Contract.objects.create(
        company=company_a,
        tenant=tenant,
        properties=prop,
        contract_number="CTR-REM-001",
        currency=base_currency,
        start_date="2026-01-01",
        end_date="2026-12-31",
        rent_amount=Decimal("800.00")
    )
    invoice = Invoice.objects.create(
        company=company_a,
        contract=contract,
        invoice_number="INV-REM-001",
        issue_date=date.today(),
        due_date=date.today(),
        currency=base_currency,
        total_amount=Decimal("800.00"),
        balance_due=Decimal("800.00"),
        status=Invoice.InvoiceStatus.PENDING
    )
    return invoice, tenant


@pytest.mark.django_db
class TestPaymentReminderTasks:
    """Pruebas unitarias para la tarea automatizada de envío de recordatorios por email."""

    def test_send_payment_reminders_task(self, setup_pending_invoice_data):
        """Verifica que se envíe un correo electrónico por cada factura con saldo pendiente."""
        invoice, tenant = setup_pending_invoice_data

        send_payment_reminders_task()

        # Comprobar la bandeja de salida simulada de Django
        assert len(mail.outbox) == 1
        email = mail.outbox[0]

        assert email.to == [tenant.email]
        assert invoice.invoice_number in email.subject
        assert tenant.business_name in email.body


