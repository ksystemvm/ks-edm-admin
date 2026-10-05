import pytest
from decimal import Decimal
from rest_framework.test import APIClient

from apps.billing.models import Invoice
from apps.contracts.models import Contract
from apps.register.models import Person, Tenant
from apps.building.models import Building, Floor, Property
from apps.companies.models import Company, Currency
from apps.authentication.models import User, UserRole


@pytest.fixture
def api_client():
    """Cliente HTTP sin autenticación para probar endpoints públicos o fallos de credenciales."""
    return APIClient()


@pytest.fixture
def base_currency(db):
    """Moneda base predeterminada para las pruebas."""
    return Currency.objects.create(
        code="USD",
        name="Dólar Estadounidense",
        symbol="$",
        is_base=True,
        is_active=True
    )


@pytest.fixture
def company_a(db):
    """Empresa A para pruebas de aislamiento multiempresa."""
    return Company.objects.create(
        name="Inmobiliaria Alfa C.A.",
        tax_id="J-12345678-0",
        email="contacto@alfa.com"
    )


@pytest.fixture
def company_b(db):
    """Empresa B para verificar la restricción de acceso entre distintas entidades."""
    return Company.objects.create(
        name="Inmobiliaria Beta S.A.",
        tax_id="J-98765432-1",
        email="contacto@beta.com"
    )


@pytest.fixture
def admin_user_company_a(db, company_a):
    """Usuario con rol ADMINISTRADOR asignado a la Empresa A."""
    return User.objects.create_user(
        username="admin_alfa",
        email="admin@alfa.com",
        password="Password123!",
        role=UserRole.ADMIN,
        company=company_a
    )


@pytest.fixture
def authenticated_client(api_client, admin_user_company_a):
    """Cliente HTTP autenticado con JWT para el Administrador de la Empresa A."""
    api_client.force_authenticate(user=admin_user_company_a)
    return api_client


@pytest.fixture
def setup_invoice(db, company_a, base_currency):
    """Fixture global para construir una factura de prueba reutilizable."""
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