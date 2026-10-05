import pytest
from datetime import date, timedelta
from decimal import Decimal
from apps.billing.models import Invoice, InvoiceDetail
from apps.billing.tasks import generate_monthly_invoices_task
from apps.contracts.models import Contract
from apps.register.models import Person, Tenant
from apps.building.models import Building, Floor, Property


@pytest.fixture
def setup_active_contract(db, company_a, base_currency):
    """Fixture que crea la infraestructura base y un contrato activo vigente."""
    person = Person.objects.create(
        company=company_a,
        first_name="María",
        last_name="Gómez",
        personal_id="V-98765432"
    )
    tenant = Tenant.objects.create(
        company=company_a,
        legal_representative=person,
        business_name="Boutique Moda C.A.",
        tax_id="J-33333333-0",
        fiscal_address="Piso 1 Local 5"
    )
    building = Building.objects.create(
        company=company_a,
        name="Centro Comercial El Dorado",
        code="CC-ED",
        address="Av. Bolivar"
    )
    floor = Floor.objects.create(building=building, number=1, name="Piso 1")
    prop = Property.objects.create(
        floor=floor,
        code="L-105",
        area_sqm=Decimal("75.00")
    )
    today = date.today()
    contract = Contract.objects.create(
        company=company_a,
        tenant=tenant,
        properties=prop,
        contract_number="CTR-2026-005",
        currency=base_currency,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=335),
        rent_amount=Decimal("1200.00"),
        maintenance_fee=Decimal("150.00"),
        surveillance_fee=Decimal("50.00"),
        status=Contract.ContractStatus.ACTIVE
    )
    return contract


@pytest.mark.django_db
class TestMonthlyInvoiceGenerationTask:
    """Suite de pruebas para la tarea automatizada de generación mensual de facturas."""

    def test_generate_monthly_invoices_success(self, setup_active_contract):
        """Verifica la generación correcta de factura y detalles desglosados para un contrato activo."""
        contract = setup_active_contract

        # Ejecutar la tarea
        result = generate_monthly_invoices_task()

        today = date.today()
        # Verificar que se creó exactamente una factura
        invoices = Invoice.objects.filter(contract=contract)
        assert invoices.count() == 1

        invoice = invoices.first()
        assert invoice.issue_date == today
        assert invoice.total_amount == Decimal("1400.00")  # 1200 + 150 + 50
        assert invoice.balance_due == Decimal("1400.00")
        assert invoice.status == Invoice.InvoiceStatus.PENDING

        # Verificar desgloses
        details = InvoiceDetail.objects.filter(invoice=invoice)
        assert details.count() == 3
        assert "1" in result

    def test_generate_monthly_invoices_idempotency(self, setup_active_contract):
        """
        Garantiza idempotencia: Ejecutar la tarea varias veces en el mismo mes 
        no debe generar facturas duplicadas.
        """
        contract = setup_active_contract

        # Primera ejecución
        generate_monthly_invoices_task()
        assert Invoice.objects.filter(contract=contract).count() == 1

        # Segunda ejecución inmediata (mismo mes)
        result = generate_monthly_invoices_task()

        # Debe mantenerse en 1 sola factura y haber omitido el contrato
        assert Invoice.objects.filter(contract=contract).count() == 1
        assert "0 facturas creadas" in result

    def test_generate_monthly_invoices_skips_inactive_contracts(self, setup_active_contract):
        """Verifica que contratos con estado DRAFT o EXPIRED sean ignorados."""
        contract = setup_active_contract
        contract.status = Contract.ContractStatus.EXPIRED
        contract.save()

        generate_monthly_invoices_task()

        assert Invoice.objects.filter(contract=contract).count() == 0