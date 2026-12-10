import pytest
from datetime import date, timedelta
from decimal import Decimal
from apps.contracts.models import Contract
from apps.contracts.tasks import update_expired_contracts_task
from apps.register.models import Person, Tenant
from apps.building.models import Building, Floor, Property


@pytest.fixture
def setup_expired_contract_data(db, company_a, base_currency):
    """Crea un contrato activo cuyo end_date ya transcurrió y uno que sigue vigente."""
    person = Person.objects.create(
        company=company_a,
        first_name="Juan",
        last_name="Pérez",
        personal_id="V-11111111"
    )
    tenant = Tenant.objects.create(
        company=company_a,
        legal_representative=person,
        business_name="Inversiones Alpha C.A.",
        tax_id="J-44444444-0",
        fiscal_address="Local 1"
    )
    building = Building.objects.create(company=company_a, name="Torre Centro", code="TC-01", address="Av. Central")
    floor = Floor.objects.create(building=building, number=1, name="Piso 1")
    prop_1 = Property.objects.create(floor=floor, code="L-101", area_sqm=Decimal("50.00"))
    prop_2 = Property.objects.create(floor=floor, code="L-102", area_sqm=Decimal("50.00"))

    today = date.today()

    # Contrato 1: Vencido ayer pero aún en estado ACTIVE
    expired_contract = Contract.objects.create(
        company=company_a,
        tenant=tenant,
        properties=prop_1,
        contract_number="CTR-EXP-001",
        currency=base_currency,
        start_date=today - timedelta(days=365),
        end_date=today - timedelta(days=1),
        rent_amount=Decimal("500.00"),
        status=Contract.ContractStatus.ACTIVE
    )

    # Contrato 2: Vigente por 6 meses más
    valid_contract = Contract.objects.create(
        company=company_a,
        tenant=tenant,
        properties=prop_2,
        contract_number="CTR-VAL-002",
        currency=base_currency,
        start_date=today,
        end_date=today + timedelta(days=180),
        rent_amount=Decimal("500.00"),
        status=Contract.ContractStatus.ACTIVE
    )

    return expired_contract, valid_contract


@pytest.mark.django_db
class TestContractMaintenanceTasks:
    """Pruebas unitarias para tareas periódicas de mantenimiento de contratos."""

    def test_update_expired_contracts_task(self, setup_expired_contract_data):
        """Verifica que solo los contratos con fecha de fin transcurrida cambien a EXPIRED."""
        expired_contract, valid_contract = setup_expired_contract_data

        result = update_expired_contracts_task()

        expired_contract.refresh_from_db()
        valid_contract.refresh_from_db()

        assert expired_contract.status == Contract.ContractStatus.EXPIRED
        assert valid_contract.status == Contract.ContractStatus.ACTIVE
        assert "1 contratos actualizados" in result