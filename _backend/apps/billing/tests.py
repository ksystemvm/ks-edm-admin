from datetime import date
from decimal import Decimal
from rest_framework import status
from rest_framework.test import APITestCase

from apps.authentication.models import User, UserRole
from apps.building.models import (
    Building,
    Floor,
    FloorType,
    PriceType,
    Property,
    PropertyStatus,
    PropertyType,
)
from apps.companies.models import Company, CompanyMember, Currency, ExchangeRate
from apps.contracts.models import Contract, ContractFee, ContractStatus
from apps.register.models import Person, PersonTypes, Tenant
from apps.billing.models import (
    BillingCharge,
    BillingConfiguration,
    ChargeStatus,
    Invoice,
    InvoiceStatus,
    PaymentMethod,
    PaymentMethodType,
    PaymentOrder,
    PaymentOrderStatus,
    Tax,
)
from apps.billing.services import BillingChargeService


class BillingModuleAPITests(APITestCase):
    def setUp(self):
        # 1. Usuario Administrador y Empresa Activa
        self.admin_user = User.objects.create_user(
            username="admin_billing",
            email="admin@ksedm.com",
            password="StrongPassword123!",
            role=UserRole.ADMIN,
        )
        self.company = Company.objects.create(
            name="Centro Comercial Plaza Mayor C.A.",
            tax_id="J-30123456-7",
        )
        CompanyMember.objects.create(
            company=self.company,
            user=self.admin_user,
            role=UserRole.ADMIN,
            is_active=True,
        )

        # 2. Monedas y Tasa de Cambio (1 USD = 45.00 VES)
        self.usd = Currency.objects.create(
            company=self.company,
            code="USD",
            name="Dólar Estadounidense",
            symbol="$",
            is_base=True,
        )
        self.ves = Currency.objects.create(
            company=self.company,
            code="VES",
            name="Bolívar Digital",
            symbol="Bs.",
            is_base=False,
        )
        ExchangeRate.objects.create(
            company=self.company,
            from_currency=self.ves,
            to_currency=self.usd,
            rate=Decimal("0.022222"),  # 1 / 45
            date=date(2026, 11, 1),
        )
        ExchangeRate.objects.create(
            company=self.company,
            from_currency=self.usd,
            to_currency=self.ves,
            rate=Decimal("45.000000"),
            date=date(2026, 11, 1),
        )

        # 3. Estructura Inmobiliaria e Inquilino
        self.owner = Person.objects.create(
            company=self.company,
            first_name="Carlos",
            last_name="Mendoza",
            personal_id="V-10222333",
            person_type=PersonTypes.OWNER,
        )
        self.building = Building.objects.create(
            company=self.company,
            owner=self.owner,
            name="Torre Empresarial",
            code="TE-01",
            address="Av. Principal",
            total_floors=3,
        )
        self.floor = Floor.objects.create(
            company=self.company,
            building=self.building,
            type=FloorType.LOW_LEVEL,
            number=0,
            code="PB",
            order=1,
        )
        self.property_unit = Property.objects.create(
            company=self.company,
            floor=self.floor,
            type=PropertyType.LOCAL,
            code="LOC-01",
            number=1,
            name="Local Esquina",
            area_sqm=Decimal("60.00"),
            status=PropertyStatus.RENTED,
        )
        self.rep = Person.objects.create(
            company=self.company,
            first_name="Laura",
            last_name="Gómez",
            personal_id="V-15444555",
            person_type=PersonTypes.CLIENT,
        )
        self.tenant = Tenant.objects.create(
            company=self.company,
            legal_representative=self.rep,
            business_name="Comercializadora Alpha C.A.",
            tax_id="J-40987654-1",
            is_active=True,
        )

        # 4. Contrato Activo desde Octubre 2026 con 3 responsabilidades + 10% mora
        self.contract = Contract.objects.create(
            company=self.company,
            tenant=self.tenant,
            property_unit=self.property_unit,
            start_date=date(2026, 10, 1),
            status=ContractStatus.ACTIVE,
        )
        ContractFee.objects.create(
            company=self.company,
            contract=self.contract,
            concept=PriceType.RENT,
            currency=self.usd,
            amount=Decimal("300.00"),
            is_percentage=False,
        )
        ContractFee.objects.create(
            company=self.company,
            contract=self.contract,
            concept=PriceType.MAINTENANCE,
            currency=self.usd,
            amount=Decimal("50.00"),
            is_percentage=False,
        )
        ContractFee.objects.create(
            company=self.company,
            contract=self.contract,
            concept=PriceType.SECURITY,
            currency=self.usd,
            amount=Decimal("30.00"),
            is_percentage=False,
        )
        ContractFee.objects.create(
            company=self.company,
            contract=self.contract,
            concept=PriceType.LATE_FEE,
            currency=self.usd,
            amount=Decimal("10.00"),
            is_percentage=True,
        )

        # 5. Configuración de Cobranza (6 días de gracia), Formas de Pago e Impuestos
        self.config = BillingConfiguration.objects.create(
            company=self.company,
            grace_days=6,
            default_late_fee_percentage=Decimal("10.00"),
            auto_apply_late_fees=True,
            default_invoice_currency=self.usd,
        )
        self.pm_cash_usd = PaymentMethod.objects.create(
            company=self.company,
            name="Efectivo USD",
            method_type=PaymentMethodType.CASH,
            currency=self.usd,
            requires_reference=False,
        )
        self.pm_pago_movil = PaymentMethod.objects.create(
            company=self.company,
            name="Pago Móvil VES",
            method_type=PaymentMethodType.PAGO_MOVIL,
            currency=self.ves,
            requires_reference=True,
        )
        self.tax_iva = Tax.objects.create(
            company=self.company,
            name="IVA General",
            code="IVA",
            rate=Decimal("16.00"),
        )

        # Autenticación y cabecera multi-empresa
        self.client.force_authenticate(user=self.admin_user)
        self.client.credentials(HTTP_X_COMPANY_ID=str(self.company.id))

    def test_generate_monthly_charges_and_global_accumulated(self):
        """
        Verifica la generación mensual (formato 2026-10 y 2026-11), la prevención de duplicados
        y la consolidación de montos globales acumulados por responsabilidad de pago.
        """
        url = "/api/billing/charges/generate-monthly/"

        res_oct = self.client.post(url, {"period": "2026-10"}, format="json")
        self.assertEqual(res_oct.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_oct.data["charges_created"], 3)

        # Re-ejecutar el mismo período no duplica cargos
        res_oct_dup = self.client.post(url, {"period": "2026-10"}, format="json")
        self.assertEqual(res_oct_dup.data["charges_created"], 0)
        self.assertEqual(res_oct_dup.data["charges_already_existed"], 3)

        res_nov = self.client.post(url, {"period": "2026-11"}, format="json")
        self.assertEqual(res_nov.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_nov.data["charges_created"], 3)

        # Consultar montos globales acumulados por responsabilidad
        acc_res = self.client.get("/api/billing/charges/accumulated-summary/")
        self.assertEqual(acc_res.status_code, status.HTTP_200_OK)

        by_concept = {item["concept"]: item for item in acc_res.data}
        self.assertEqual(Decimal(str(by_concept[PriceType.RENT]["total_billed"])), Decimal("600.00"))
        self.assertEqual(Decimal(str(by_concept[PriceType.MAINTENANCE]["total_billed"])), Decimal("100.00"))
        self.assertEqual(Decimal(str(by_concept[PriceType.SECURITY]["total_billed"])), Decimal("60.00"))

    def test_late_fee_applied_only_after_six_grace_days(self):
        """
        Verifica que al pasar 6 días desde el inicio del período (grace_deadline),
        se aplique el 10% de mora sobre Canon Base + Mantenimiento/Servicios.
        """
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-10")

        # Día 6 (2026-10-07): aún dentro del plazo sin mora
        res_within = BillingChargeService.apply_overdue_late_fees(
            company=self.company, reference_date=date(2026, 10, 7)
        )
        self.assertEqual(res_within["charges_penalized"], 0)

        # Día 7 (2026-10-08): vencidos los 6 días de gracia -> aplica 10% mora
        res_overdue = BillingChargeService.apply_overdue_late_fees(
            company=self.company, reference_date=date(2026, 10, 8)
        )
        self.assertEqual(res_overdue["charges_penalized"], 3)
        # 10% de (300 + 50 + 30) = 38.00 USD
        self.assertEqual(Decimal(res_overdue["total_late_fee_added"]), Decimal("38.00"))

        rent_oct = BillingCharge.objects.get(period="2026-10", concept=PriceType.RENT)
        self.assertEqual(rent_oct.late_fee_amount, Decimal("30.00"))
        self.assertEqual(rent_oct.status, ChargeStatus.OVERDUE)

    def test_fifo_payment_allocation_from_oldest_to_newest_period(self):
        """
        Verifica que al registrar un pago con deudas de períodos anteriores (2026-10 y 2026-11),
        se asignen primero a los períodos más antiguos y luego a los más recientes.
        """
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-10")
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-11")
        BillingChargeService.apply_overdue_late_fees(
            company=self.company, reference_date=date(2026, 10, 8)
        )

        # Deuda 2026-10 con mora: 330 + 55 + 33 = 418.00 USD
        # Deuda 2026-11 sin mora: 300 + 50 + 30 = 380.00 USD
        # Total adeudado: 798.00 USD. Pagamos 450.00 USD.
        payload = {
            "tenant": self.tenant.id,
            "currency": self.usd.id,
            "payment_date": "2026-11-05",
            "requires_invoice": False,
            "lines": [
                {
                    "payment_method": self.pm_cash_usd.id,
                    "currency": self.usd.id,
                    "amount_received": "450.00",
                }
            ],
        }
        response = self.client.post("/api/billing/payment-orders/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # Todos los cargos de 2026-10 deben quedar PAGADOS
        oct_charges = BillingCharge.objects.filter(period="2026-10")
        for ch in oct_charges:
            self.assertEqual(ch.status, ChargeStatus.PAID)
            self.assertEqual(ch.pending_amount, Decimal("0.00"))

        # Los 32.00 USD sobrantes deben amortizar el primer concepto de 2026-11 (MAINTENANCE en orden alfabético)
        nov_total_paid = sum(
            ch.total_paid for ch in BillingCharge.objects.filter(period="2026-11")
        )
        self.assertEqual(nov_total_paid, Decimal("32.00"))

        # Verificar estado de cuenta / saldo pendiente del inquilino (798 - 450 = 348.00 USD)
        stmt = self.client.get(f"/api/billing/charges/tenant-statement/?tenant_id={self.tenant.id}")
        self.assertEqual(stmt.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(str(stmt.data["total_pending_by_currency"]["USD"])), Decimal("348.00"))
        self.assertEqual(stmt.data["oldest_debt_period"], "2026-11")

    def test_targeted_partial_payment_to_canon_base_only(self):
        """
        Verifica el abono parcial dirigido exclusivamente al Canon Base (RENT),
        sin afectar Mantenimiento ni Vigilancia.
        """
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-10")
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-11")

        # Abono parcial de 200.00 USD dirigido únicamente a RENT
        payload = {
            "tenant": self.tenant.id,
            "currency": self.usd.id,
            "payment_date": "2026-11-02",
            "target_concept": PriceType.RENT,
            "requires_invoice": False,
            "lines": [
                {
                    "payment_method": self.pm_cash_usd.id,
                    "currency": self.usd.id,
                    "amount_received": "200.00",
                }
            ],
        }
        response = self.client.post("/api/billing/payment-orders/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        rent_oct = BillingCharge.objects.get(period="2026-10", concept=PriceType.RENT)
        maint_oct = BillingCharge.objects.get(period="2026-10", concept=PriceType.MAINTENANCE)
        surv_oct = BillingCharge.objects.get(period="2026-10", concept=PriceType.SECURITY)

        self.assertEqual(rent_oct.principal_paid, Decimal("200.00"))
        self.assertEqual(rent_oct.pending_amount, Decimal("100.00"))
        self.assertEqual(rent_oct.status, ChargeStatus.PARTIAL)

        # Mantenimiento y Vigilancia permanecen intactos
        self.assertEqual(maint_oct.total_paid, Decimal("0.00"))
        self.assertEqual(surv_oct.total_paid, Decimal("0.00"))

    def test_multicurrency_payment_order_without_tax_and_invoice_correlatives(self):
        """
        Verifica:
        1. Pago mixto en moneda base (200 USD) + moneda cambiaria (4500 VES = 100 USD).
        2. Orden de pago registrada SIN impuesto por 300.00 USD.
        3. Emisión de factura con IVA 16%, correlativo INV-2026/11/0001 y respaldo
           automático de números fiscales cuando no se ingresan.
        """
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-11")

        payload = {
            "tenant": self.tenant.id,
            "currency": self.usd.id,
            "payment_date": "2026-11-04",
            "requires_invoice": True,
            "tax_ids": [self.tax_iva.id],
            "fiscal_invoice_number": "",
            "fiscal_control_number": "",
            "lines": [
                {
                    "payment_method": self.pm_cash_usd.id,
                    "currency": self.usd.id,
                    "amount_received": "200.00",
                },
                {
                    "payment_method": self.pm_pago_movil.id,
                    "currency": self.ves.id,
                    "amount_received": "4500.00",
                    "reference_number": "PM-112233",
                },
            ],
        }
        response = self.client.post("/api/billing/payment-orders/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # La Orden de Pago se registra SIN impuesto (200 + 100 = 300.00 USD)
        po = PaymentOrder.objects.get(pk=response.data["id"])
        self.assertEqual(po.total_amount, Decimal("300.00"))
        self.assertEqual(po.payment_lines.count(), 2)

        # La Factura sí incorpora impuestos y genera el correlativo INV-2026/11/0001
        invoice = po.invoice
        self.assertIsNotNone(invoice)
        self.assertEqual(invoice.internal_number, "INV-2026/11/0001")
        self.assertEqual(invoice.fiscal_invoice_number, "INV-2026/11/0001")
        self.assertEqual(invoice.fiscal_control_number, "INV-2026/11/0001")
        self.assertEqual(invoice.subtotal_amount, Decimal("300.00"))
        self.assertEqual(invoice.tax_amount, Decimal("48.00"))
        self.assertEqual(invoice.total_amount, Decimal("348.00"))

    def test_custom_fiscal_numbers_and_void_reversal(self):
        """
        Verifica el ingreso manual de número de factura y control fiscal,
        y la reversión de saldos al anular factura y orden de pago.
        """
        BillingChargeService.generate_monthly_charges(company=self.company, period="2026-11")

        # 1. Registrar Orden de Pago sin factura
        po_res = self.client.post(
            "/api/billing/payment-orders/",
            {
                "tenant": self.tenant.id,
                "currency": self.usd.id,
                "payment_date": "2026-11-05",
                "requires_invoice": False,
                "lines": [
                    {
                        "payment_method": self.pm_cash_usd.id,
                        "currency": self.usd.id,
                        "amount_received": "80.00",
                    }
                ],
            },
            format="json",
        )
        po_id = po_res.data["id"]

        # 2. Emitir factura posterior con correlativos fiscales personalizados
        inv_res = self.client.post(
            "/api/billing/invoices/generate-from-orders/",
            {
                "tenant": self.tenant.id,
                "payment_order_ids": [po_id],
                "tax_ids": [self.tax_iva.id],
                "fiscal_invoice_number": "00008912",
                "fiscal_control_number": "00-004510",
                "issue_date": "2026-11-05",
            },
            format="json",
        )
        self.assertEqual(inv_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(inv_res.data["internal_number"], "INV-2026/11/0001")
        self.assertEqual(inv_res.data["fiscal_invoice_number"], "00008912")
        self.assertEqual(inv_res.data["fiscal_control_number"], "00-004510")

        # 3. No se puede anular la orden de pago mientras la factura esté emitida
        void_po_fail = self.client.post(
            f"/api/billing/payment-orders/{po_id}/void/",
            {"reason": "Error en monto"},
            format="json",
        )
        self.assertEqual(void_po_fail.status_code, status.HTTP_400_BAD_REQUEST)

        # 4. Anular la factura y luego anular la orden de pago -> restaura la deuda
        inv_id = inv_res.data["id"]
        void_inv = self.client.post(
            f"/api/billing/invoices/{inv_id}/void/",
            {"reason": "Error en datos fiscales del cliente"},
            format="json",
        )
        self.assertEqual(void_inv.status_code, status.HTTP_200_OK)
        self.assertEqual(Invoice.objects.get(pk=inv_id).status, InvoiceStatus.VOIDED)

        void_po_ok = self.client.post(
            f"/api/billing/payment-orders/{po_id}/void/",
            {"reason": "Reverso completo de operación"},
            format="json",
        )
        self.assertEqual(void_po_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(PaymentOrder.objects.get(pk=po_id).status, PaymentOrderStatus.VOIDED)

        # La deuda total vuelve a 380.00 USD
        total_pending = sum(
            ch.pending_amount for ch in BillingCharge.objects.filter(period="2026-11")
        )
        self.assertEqual(total_pending, Decimal("380.00"))