from datetime import date, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.companies.models import Company, CompanyMembership, Currency
from apps.register.models import Person, PersonTypes, Provider, Tenant
from apps.building.models import Building, Floor, FloorType, PriceType, Property, PropertyStatus, PropertyType
from apps.contracts.models import Contract, ContractStatus
from apps.billing.models import BillingCharge, ChargeStatus, PaymentMethod, PaymentMethodType, Tax
from apps.billing.services import PaymentService
from apps.expenses.models import Expense, ExpenseCategory
from apps.expenses.services import ExpensePaymentService
from apps.reports.models import DocumentPrintLog, PrintedDocumentType

User = get_user_model()


class ReportsAndPDFTestCase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='admin_rep', password='secret', first_name='Carlos', last_name='Admin')
        self.company = Company.objects.create(name='Inmobiliaria EDM C.A.', tax_id='J-12345678-9')
        self.other_company = Company.objects.create(name='Otra Empresa S.A.', tax_id='J-99999999-0')
        CompanyMembership.objects.create(user=self.user, company=self.company, role='ADMIN', is_active=True)

        self.usd = Currency.objects.create(company=self.company, code='USD', name='Dólar', symbol='$', is_base=True)
        self.method = PaymentMethod.objects.create(
            company=self.company, name='Transferencia USD', method_type=PaymentMethodType.TRANSFER, currency=self.usd
        )
        self.iva = Tax.objects.create(company=self.company, name='IVA', code='IVA', rate=Decimal('16.00'))

        owner = Person.objects.create(
            company=self.company, first_name='Ana', last_name='Propietaria',
            personal_id='V-10000001', person_type=PersonTypes.OWNER
        )
        rep = Person.objects.create(
            company=self.company, first_name='Luis', last_name='Inquilino',
            personal_id='V-20000002', person_type=PersonTypes.CLIENT
        )
        self.tenant = Tenant.objects.create(
            company=self.company, business_name='Comercial Norte C.A.', tax_id='J-30111222-3', legal_representative=rep
        )
        self.building = Building.objects.create(company=self.company, name='Torre Centro', code='TC', owner=owner)
        floor = Floor.objects.create(company=self.company, building=self.building, number=1, code='P1', type=FloorType.COMMERCIAL)
        self.prop = Property.objects.create(
            company=self.company, floor=floor, number=1, code='L-01', name='Local 1',
            type=PropertyType.COMMERCIAL_SPACE, status=PropertyStatus.RENTED, area_sqm=Decimal('50.00')
        )
        self.contract = Contract.objects.create(
            company=self.company, tenant=self.tenant, property_unit=self.prop,
            start_date=date(2026, 1, 1), end_date=date(2026, 12, 31), status=ContractStatus.ACTIVE
        )
        self.charge = BillingCharge.objects.create(
            company=self.company, tenant=self.tenant, contract=self.contract,
            period='2026-11', concept=PriceType.RENT, currency=self.usd,
            base_amount=Decimal('500.00'), issue_date=date(2026, 11, 1),
            grace_deadline=date(2026, 11, 7), status=ChargeStatus.PENDING
        )

        # Registrar Orden de Pago y Factura
        res = PaymentService.register_payment(
            company=self.company,
            tenant=self.tenant,
            currency=self.usd,
            lines_data=[{'payment_method': self.method, 'currency': self.usd, 'amount_received': Decimal('300.00')}],
            payment_date=date(2026, 11, 5),
            requires_invoice=True,
            tax_ids=[self.iva.id],
            user=self.user,
        )
        self.payment_order = res['payment_order']
        self.invoice = res['invoice']

        # Registrar Gasto y Comprobante de Egreso
        cat = ExpenseCategory.objects.create(company=self.company, name='Mantenimiento')
        prov = Provider.objects.create(company=self.company, name='Servicios Técnicos SRL', tax_id='J-40555666-7')
        exp = Expense.objects.create(
            company=self.company, period='2026-11', category=cat, provider=prov, building=self.building,
            currency=self.usd, subtotal_amount=Decimal('100.00'), total_amount=Decimal('100.00'),
            issue_date=date(2026, 11, 6), description='Revisión eléctrica'
        )
        self.expense_payment = ExpensePaymentService.register_payment(
            company=self.company,
            currency=self.usd,
            provider=prov,
            expense_ids=[exp.id],
            lines_data=[{'payment_method': self.method, 'currency': self.usd, 'amount_paid': Decimal('100.00')}],
            payment_date=date(2026, 11, 6),
            user=self.user,
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.headers = {'HTTP_X_COMPANY_ID': str(self.company.id)}

    def test_download_receipts_and_audit_logs(self):
        endpoints = [
            (f'/api/reports/documents/payment-order/{self.payment_order.id}/pdf/', PrintedDocumentType.PAYMENT_ORDER),
            (f'/api/reports/documents/invoice/{self.invoice.id}/pdf/', PrintedDocumentType.INVOICE),
            (f'/api/reports/documents/expense-payment/{self.expense_payment.id}/pdf/', PrintedDocumentType.EXPENSE_PAYMENT),
            (f'/api/reports/documents/tenant-statement/{self.tenant.id}/pdf/', PrintedDocumentType.TENANT_STATEMENT),
        ]
        for url, doc_type in endpoints:
            resp = self.client.get(url, **self.headers)
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp['Content-Type'], 'application/pdf')
            self.assertTrue(resp.content.startswith(b'%PDF-'))
            self.assertTrue(DocumentPrintLog.objects.filter(company=self.company, document_type=doc_type).exists())

    def test_dashboard_and_aging_analytics(self):
        resp_kpi = self.client.get('/api/reports/documents/dashboard-kpis/?period=2026-11', **self.headers)
        self.assertEqual(resp_kpi.status_code, 200)
        self.assertEqual(resp_kpi.data['occupancy']['occupancy_rate_pct'], 100.0)
        self.assertEqual(resp_kpi.data['cash_flow_by_currency']['USD']['net_cash_flow'], Decimal('200.00'))

        # Saldo pendiente de 200.00 USD tras vencimiento (> 6 días)
        future_date = (date(2026, 11, 7) + timedelta(days=15)).isoformat()
        resp_aging = self.client.get(f'/api/reports/documents/receivables-aging/?as_of_date={future_date}', **self.headers)
        self.assertEqual(resp_aging.status_code, 200)
        self.assertEqual(resp_aging.data['totals_by_currency']['USD']['days_1_30'], Decimal('200.00'))