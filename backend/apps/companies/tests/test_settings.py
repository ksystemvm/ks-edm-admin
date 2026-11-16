from datetime import date
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyMember, CompanySettings, ContractExpirationPolicy
from apps.authentication.models import UserRole
from apps.billing.models import BillingConfiguration
from apps.expenses.models import ExpenseCategory
from apps.register.models import Person, PersonTypes, Tenant
from apps.building.models import Building, Floor, FloorType, Property, PropertyStatus, PropertyType
from apps.contracts.models import Contract, ContractStatus
from apps.contracts.tasks import expire_overdue_contracts_task

User = get_user_model()


class CompanySettingsAndTasksTestCase(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='cfg_admin', password='secret')
        self.company = Company.objects.create(name='Administradora Central C.A.', tax_id='J-11122233-4')
        CompanyMember.objects.create(
            user=self.admin, company=self.company, role=UserRole.ADMIN, is_active=True
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.admin)
        self.headers = {'HTTP_X_COMPANY_ID': str(self.company.id)}

    def test_seed_defaults_and_settings_sync(self):
        call_command('seed_company_defaults', company_id=self.company.id)
        self.assertTrue(ExpenseCategory.objects.filter(company=self.company).exists())

        # Actualizar días de gracia y política de contratos vía API
        resp = self.client.patch(
            '/api/companies/settings/current/',
            {
                'contract_expiration_policy': ContractExpirationPolicy.CUSTOM_MONTHS,
                'default_contract_duration_months': 6,
                'grace_days': 10,
                'default_late_fee_percentage': '5.00',
            },
            format='json',
            **self.headers,
        )
        self.assertEqual(resp.status_code, 200)

        # Verificar sincronización con BillingConfiguration
        billing_cfg = BillingConfiguration.objects.get(company=self.company)
        self.assertEqual(billing_cfg.grace_days, 10)
        self.assertEqual(billing_cfg.default_late_fee_percentage, Decimal('5.00'))

        # Verificar cálculo de fecha fin de contrato (6 meses desde 2026-03-01 -> 2026-08-31)
        settings_obj = CompanySettings.objects.get(company=self.company)
        self.assertEqual(settings_obj.calculate_contract_end_date(date(2026, 3, 1)), date(2026, 8, 31))

    def test_expire_overdue_contracts_task(self):
        owner = Person.objects.create(
            company=self.company, first_name='Pedro', personal_id='V-9988776', person_type=PersonTypes.OWNER
        )
        rep = Person.objects.create(
            company=self.company, first_name='Marta', personal_id='V-5544332', person_type=PersonTypes.CLIENT
        )
        tenant = Tenant.objects.create(
            company=self.company, business_name='Tienda Sur', tax_id='J-88776655-1', legal_representative=rep
        )
        building = Building.objects.create(company=self.company, name='Edif Sur', code='ES', owner=owner)
        floor = Floor.objects.create(company=self.company, building=building, number=1, code='P1', type=FloorType.COMMERCIAL)
        prop = Property.objects.create(
            company=self.company, floor=floor, number=1, code='L-05', name='Local 5',
            type=PropertyType.COMMERCIAL_SPACE, status=PropertyStatus.RENTED
        )
        # Contrato vencido en año anterior
        contract = Contract.objects.create(
            company=self.company, tenant=tenant, property_unit=prop,
            start_date=date(2025, 1, 1), status=ContractStatus.ACTIVE
        )

        expire_overdue_contracts_task()

        contract.refresh_from_db()
        prop.refresh_from_db()
        self.assertEqual(contract.status, ContractStatus.EXPIRED)
        self.assertEqual(prop.status, PropertyStatus.AVAILABLE)