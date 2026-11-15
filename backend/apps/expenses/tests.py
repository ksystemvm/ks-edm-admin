from datetime import date
from decimal import Decimal
from rest_framework import status
from rest_framework.test import APITestCase

from apps.authentication.models import User, UserRole
from apps.building.models import Building, Floor, FloorType, Property, PropertyType
from apps.companies.models import Company, CompanyMember, Currency, ExchangeRate
from apps.register.models import Person, PersonTypes, Provider, ProviderCategory
from apps.billing.models import PaymentMethod, PaymentMethodType
from apps.expenses.models import (
    Expense,
    ExpenseCategory,
    ExpensePayment,
    ExpensePaymentStatus,
    ExpenseStatus,
    MaintenanceOrder,
    MaintenanceStatus,
)


class ExpensesModuleAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username="admin_expenses",
            email="expenses@ksedm.com",
            password="StrongPassword123!",
            role=UserRole.ADMIN,
        )
        self.company = Company.objects.create(name="Torre Comercial C.A.", tax_id="J-30998877-1")
        CompanyMember.objects.create(
            company=self.company, user=self.admin_user, role=UserRole.ADMIN, is_active=True
        )

        self.usd = Currency.objects.create(
            company=self.company, code="USD", name="Dólar", symbol="$", is_base=True
        )
        self.ves = Currency.objects.create(
            company=self.company, code="VES", name="Bolívar", symbol="Bs.", is_base=False
        )
        ExchangeRate.objects.create(
            company=self.company,
            from_currency=self.ves,
            to_currency=self.usd,
            rate=Decimal("0.025000"),  # 1 USD = 40 VES
            date=date(2026, 11, 1),
        )

        self.owner = Person.objects.create(
            company=self.company,
            first_name="Luis",
            last_name="Pérez",
            personal_id="V-11222333",
            person_type=PersonTypes.OWNER,
        )
        self.building = Building.objects.create(
            company=self.company, owner=self.owner, name="Plaza Norte", code="PN-01", address="Av. Norte"
        )
        self.floor = Floor.objects.create(
            company=self.company, building=self.building, type=FloorType.LOW_LEVEL, number=0, code="PB", order=1
        )
        self.prop = Property.objects.create(
            company=self.company, floor=self.floor, type=PropertyType.LOCAL, code="L-01", number=1
        )

        self.prov_cat = ProviderCategory.objects.create(company=self.company, name="Plomería")
        self.provider = Provider.objects.create(
            company=self.company,
            category=self.prov_cat,
            name="Servicios Hidráulicos C.A.",
            tax_id="J-40112233-9",
        )
        self.exp_cat = ExpenseCategory.objects.create(
            company=self.company, name="Mantenimiento Correctivo", code="5102"
        )

        self.pm_usd = PaymentMethod.objects.create(
            company=self.company, name="Efectivo USD", method_type=PaymentMethodType.CASH, currency=self.usd
        )
        self.pm_ves = PaymentMethod.objects.create(
            company=self.company, name="Transferencia VES", method_type=PaymentMethodType.TRANSFER, currency=self.ves
        )

        self.client.force_authenticate(user=self.admin_user)
        self.client.credentials(HTTP_X_COMPANY_ID=str(self.company.id))

    def test_maintenance_to_expense_and_multicurrency_payment_flow(self):
        # 1. Crear Orden de Mantenimiento
        om_res = self.client.post(
            "/api/expenses/maintenance-orders/",
            {
                "building": self.building.id,
                "property_unit": self.prop.id,
                "provider": self.provider.id,
                "title": "Reparación de tubería principal",
                "description": "Fuga en bajante del local L-01",
                "priority": "HIGH",
                "scheduled_date": "2026-11-10",
                "currency": self.usd.id,
                "estimated_cost": "120.00",
            },
            format="json",
        )
        self.assertEqual(om_res.status_code, status.HTTP_201_CREATED)
        om_id = om_res.data["id"]
        self.assertEqual(om_res.data["order_number"], "OM-2026/11/0001")

        # 2. Completar Orden y convertirla en Gasto (100 USD + 16 USD IVA = 116 USD)
        self.client.post(f"/api/expenses/maintenance-orders/{om_id}/complete/", {}, format="json")
        self.assertEqual(MaintenanceOrder.objects.get(pk=om_id).status, MaintenanceStatus.COMPLETED)

        exp_res = self.client.post(
            f"/api/expenses/maintenance-orders/{om_id}/create-expense/",
            {
                "category": self.exp_cat.id,
                "currency": self.usd.id,
                "subtotal_amount": "100.00",
                "tax_amount": "16.00",
                "supplier_invoice_number": "FAC-00412",
                "issue_date": "2026-11-12",
            },
            format="json",
        )
        self.assertEqual(exp_res.status_code, status.HTTP_201_CREATED)
        exp_id = exp_res.data["id"]
        self.assertEqual(exp_res.data["expense_number"], "EXP-2026/11/0001")
        self.assertEqual(Decimal(exp_res.data["total_amount"]), Decimal("116.00"))

        # 3. Registrar Comprobante de Egreso multimoneda (66 USD + 2000 VES [50 USD] = 116 USD)
        pay_res = self.client.post(
            "/api/expenses/payments/",
            {
                "provider": self.provider.id,
                "currency": self.usd.id,
                "payment_date": "2026-11-14",
                "expense_ids": [exp_id],
                "lines": [
                    {"payment_method": self.pm_usd.id, "currency": self.usd.id, "amount_paid": "66.00"},
                    {
                        "payment_method": self.pm_ves.id,
                        "currency": self.ves.id,
                        "amount_paid": "2000.00",
                        "reference_number": "TRF-778899",
                    },
                ],
            },
            format="json",
        )
        self.assertEqual(pay_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(pay_res.data["payment_number"], "CE-2026/11/0001")

        expense = Expense.objects.get(pk=exp_id)
        self.assertEqual(expense.status, ExpenseStatus.PAID)
        self.assertEqual(expense.pending_amount, Decimal("0.00"))

        # 4. Verificar flujo de caja neto del período 2026-11
        cf_res = self.client.get("/api/expenses/records/cash-flow/?period=2026-11")
        self.assertEqual(cf_res.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(str(cf_res.data[0]["net_cash_flow"])), Decimal("-116.00"))

        # 5. Anular comprobante de egreso restaura la cuenta por pagar
        ce_id = pay_res.data["id"]
        void_res = self.client.post(
            f"/api/expenses/payments/{ce_id}/void/",
            {"reason": "Transferencia devuelta por el banco"},
            format="json",
        )
        self.assertEqual(void_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ExpensePayment.objects.get(pk=ce_id).status, ExpensePaymentStatus.VOIDED)
        expense.refresh_from_db()
        self.assertEqual(expense.status, ExpenseStatus.PENDING)
        self.assertEqual(expense.pending_amount, Decimal("116.00"))