# apps/core/management/commands/seed_company_defaults.py
from decimal import Decimal
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.companies.models import (
    Company, 
    CompanySettings, 
    Currency, 
    ExchangeRate,
    ContractExpirationPolicy
)
from apps.register.models import (
    Person, 
    Tenant, 
    Provider, 
    PersonTypes, 
    ProviderCategory
)
from apps.billing.models import (
    BillingConfiguration,
    PaymentMethod,
    PaymentMethodType,
    Tax,
)
from apps.expenses.models import (
    ExpenseCategory
)

class Command(BaseCommand):
    help = (
        "Inicializa los catálogos y configuraciones por defecto de una empresa "
        "(monedas, categorías de proveedores, configuración de cobranza, impuestos y formas de pago)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--company-id',
            type=int,
            help="ID de la empresa específica a inicializar."
        )
        parser.add_argument(
            '--all',
            action='store_true',
            help="Sincronizar todas las empresas activas registradas."
        )
        parser.add_argument(
            '--create-default',
            action='store_true',
            help="Crea una empresa principal por defecto si no existe ninguna en el sistema."
        )

    def handle(self, *args, **options):
        company_id = options.get('company_id')
        seed_all = options.get('all')
        create_default = options.get('create_default')

        if not any([company_id, seed_all, create_default]):
            raise CommandError(
                "Debes especificar una opción válida: '--company-id <id>', '--all' o '--create-default'."
            )

        companies = []

        if create_default:
            default_company = self._get_or_create_default_company()
            companies.append(default_company)

        if seed_all:
            existing = list(Company.objects.filter(is_active=True))
            if not existing and not companies:
                self.stdout.write(self.style.WARNING("No existen empresas activas en la base de datos."))
                return
            for comp in existing:
                if comp not in companies:
                    companies.append(comp)

        elif company_id:
            try:
                comp = Company.objects.get(id=company_id)
                if comp not in companies:
                    companies.append(comp)
            except Company.DoesNotExist:
                raise CommandError(f"No se encontró ninguna empresa con el ID {company_id}.")

        for company in companies:
            self.stdout.write(self.style.MIGRATE_HEADING(f"\n========================================================"))
            self.stdout.write(self.style.MIGRATE_HEADING(f" Inicializando Empresa: {company.name} (ID: {company.id})"))
            self.stdout.write(self.style.MIGRATE_HEADING(f"========================================================"))

            with transaction.atomic():
                self._seed_currencies_and_rates(company)
                self._seed_person(company)
                self._seed_provider_categories(company)
                self._seed_billing_configuration(company)
                self._seed_taxes(company)
                self._seed_payment_methods(company)

        self.stdout.write(self.style.SUCCESS("\n[OK] Sembrado de configuraciones iniciales finalizado con éxito."))

    def _get_or_create_default_company(self) -> Company:
        """Garantiza la existencia de una empresa operativa inicial en el sistema."""
        company, created = Company.objects.get_or_create(
            tax_id='J-00000000-0',
            defaults={
                'name': 'Empresa Principal, C.A.',
                'email': 'contacto@empresa.local',
                'phone': '+58 212 0000000',
                'address': 'Sede Comercial Principal, Zona Industrial',
                'is_active': True,
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Empresa por defecto creada: {company.name} ({company.tax_id})"))
        else:
            self.stdout.write(f"  * Empresa por defecto identificada: {company.name} ({company.tax_id})")
        return company

    def _seed_currencies_and_rates(self, company: Company):
        """Configura moneda base, moneda secundaria y tasa de cambio inicial."""
        # Moneda Base (Dólar estadounidense como base contable estándar o Bolívar según operativa)
        usd, _ = Currency.objects.update_or_create(
            company=company,
            code='USD',
            defaults={
                'name': 'Dólar Estadounidense',
                'symbol': '$',
                'is_base': True,
                'is_active': True,
            }
        )

        ves, _ = Currency.objects.update_or_create(
            company=company,
            code='VES',
            defaults={
                'name': 'Bolívares',
                'symbol': 'Bs.',
                'is_base': False,
                'is_active': True,
            }
        )

        eur, _ = Currency.objects.update_or_create(
            company=company,
            code='EUR',
            defaults={
                'name': 'Euro',
                'symbol': '€',
                'is_base': False,
                'is_active': True,
            }
        )

        # Tasa de cambio de referencia del día
        ExchangeRate.objects.get_or_create(
            company=company,
            from_currency=usd,
            to_currency=ves,
            date=timezone.localdate(),
            defaults={'rate': Decimal('1.000000')}
        )

        self.stdout.write("  [+] Monedas (USD base, VES, EUR) y tasa cambiaria por defecto registrada.")

    def _seed_person(self, company: Company):
        """Garantiza el registro de una Persona por Tipo por Defecto"""
        person, created = Person.objects.update_or_create(
            company=company,
            first_name="Persona",
            last_name="Representante",
            personal_id="V-00000000",
            phone="+58 424-1234567",
            email="persona@correo.local",
            person_type=PersonTypes.CLIENT,
            address="Zona residencial sur",
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Persona (Cliente) registrada con exito."))
        else:
            self.stdout.write(f"  * Persona ya estaba registrada: {person.full_name} ({person.get_person_type_display()})")

        person, created = Person.objects.update_or_create(
            company=company,
            first_name="Persona",
            last_name="Administrador",
            personal_id="V-00000001",
            phone="+58 424-4321987",
            email="admin@correo.local",
            person_type=PersonTypes.ADMINISTRATOR,
            address="Zona residencial norte",
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Persona (Administrador) registrada con exito."))
        else:
            self.stdout.write(f"  * Persona ya estaba registrada: {person.full_name} ({person.get_person_type_display()})")

        person, created = Person.objects.update_or_create(
            company=company,
            first_name="Persona",
            last_name="Proveedor",
            personal_id="V-00000002",
            phone="+58 424-4321123",
            email="provider@correo.local",
            person_type=PersonTypes.PROVIDER,
            address="Zona Comercial Centro",
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Persona (Proveedor) registrada con exito."))
        else:
            self.stdout.write(f"  * Persona ya estaba registrada: {person.full_name} ({person.get_person_type_display()})")

        person, created = Person.objects.update_or_create(
            company=company,
            first_name="Persona",
            last_name="Owner",
            personal_id="V-10000000",
            phone="+58 422-4321123",
            email="owner@correo.local",
            person_type=PersonTypes.OWNER,
            address="Zona Residencial Este",
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Persona (Propietario) registrada con exito."))
        else:
            self.stdout.write(f"  * Persona ya estaba registrada: {person.full_name} ({person.get_person_type_display()})")

        person, created = Person.objects.update_or_create(
            company=company,
            first_name="Persona",
            last_name="Worker",
            personal_id="V-10000001",
            phone="+58 416-4321123",
            email="worker@correo.local",
            person_type=PersonTypes.WORKER,
            address="Zona Residencial Oeste",
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"  * Persona (Trabajador) registrada con exito."))
        else:
            self.stdout.write(f"  * Persona ya estaba registrada: {person.full_name} ({person.get_person_type_display()})")

    def _seed_provider_categories(self, company: Company):
        # Categorías de Proveedores (apps.register)
        default_provider_categories = [
            ('Plomería y Sanitarios', 'Reparación de tuberías, grifería, bombas de agua y drenajes.'),
            ('Electricidad e Iluminación', 'Instalaciones eléctricas, tableros, luminarias y cableado.'),
            ('Aire Acondicionado y Climatización', 'Mantenimiento preventivo y correctivo de chillers y splits.'),
            ('Seguridad y Vigilancia', 'Servicios de vigilancia física, CCTV y control de acceso.'),
            ('Limpieza y Mantenimiento General', 'Aseo de áreas comunes, jardinería y conserjería.'),
            ('Ferretería y Suministros', 'Compra de materiales de construcción, pintura e insumos.'),
            ('Ascensores y Equipos', 'Mantenimiento técnico de elevadores y plantas eléctricas.'),
        ]
        for cat_name, cat_desc in default_provider_categories:
            ProviderCategory.objects.get_or_create(
                company=company,
                name=cat_name,
                defaults={'description': cat_desc},
            )

        self.stdout.write(self.style.SUCCESS(f"  * Categorías de Proveedores registradas con exito."))


    def _seed_taxes(self, company: Company):
        default_taxes = [
            {
                'code': 'IVA',
                'name': 'Impuesto al Valor Agregado (IVA 16%)',
                'rate': Decimal('16.00'),
                'applies_to_foreign_currency': False,
                'description': 'Alícuota general aplicable a cánones y servicios gravados.',
            },
            {
                'code': 'IGTF',
                'name': 'Impuesto a las Grandes Transacciones Financieras (IGTF 3%)',
                'rate': Decimal('3.00'),
                'applies_to_foreign_currency': True,
                'description': 'Aplicable a pagos recibidos en divisas o moneda extranjera.',
            },
            {
                'code': 'EXENTO',
                'name': 'Exento de Impuesto (0%)',
                'rate': Decimal('0.00'),
                'applies_to_foreign_currency': False,
                'description': 'Operaciones o conceptos exentos de carga tributaria.',
            },
        ]
        for tax_data in default_taxes:
            Tax.objects.get_or_create(
                company=company,
                code=tax_data['code'],
                defaults={
                    'name': tax_data['name'],
                    'rate': tax_data['rate'],
                    'applies_to_foreign_currency': tax_data['applies_to_foreign_currency'],
                    'description': tax_data['description'],
                },
            )

        self.stdout.write(self.style.SUCCESS(f"  * Catálogo de Impuestos registrados con exito."))


    def _seed_payment_methods(self, company: Company):
        usd = Currency.objects.filter(company=company, code="USD").first()
        ves = Currency.objects.filter(company=company, code="VES").first()
        default_payment_methods = [
            {
                'name': 'Efectivo USD',
                'method_type': PaymentMethodType.CASH,
                'currency': usd,
                'requires_reference': False,
                'account_details': 'Caja Principal Divisas',
            },
            {
                'name': 'Zelle',
                'method_type': PaymentMethodType.ZELLE,
                'currency': usd,
                'requires_reference': True,
                'account_details': 'Cuenta Zelle Corporativa',
            },
            {
                'name': 'Transferencia Internacional USD',
                'method_type': PaymentMethodType.TRANSFER,
                'currency': usd,
                'requires_reference': True,
                'account_details': 'Cuenta Bancaria en Divisas',
            },
            {
                'name': 'Efectivo VES',
                'method_type': PaymentMethodType.CASH,
                'currency': ves,
                'requires_reference': False,
                'account_details': 'Caja Principal Moneda Nacional',
            },
            {
                'name': 'Transferencia Bancaria VES',
                'method_type': PaymentMethodType.TRANSFER,
                'currency': ves,
                'requires_reference': True,
                'account_details': 'Cuenta Corriente Nacional',
            },
            {
                'name': 'Pago Móvil VES',
                'method_type': PaymentMethodType.PAGO_MOVIL,
                'currency': ves,
                'requires_reference': True,
                'account_details': 'Pago Móvil Interbancario',
            },
            {
                'name': 'Tarjeta / Punto de Venta VES',
                'method_type': PaymentMethodType.CARD,
                'currency': ves,
                'requires_reference': True,
                'account_details': 'Terminal Punto de Venta',
            },
        ]
        for pm_data in default_payment_methods:
            PaymentMethod.objects.get_or_create(
                company=company,
                name=pm_data['name'],
                defaults={
                    'method_type': pm_data['method_type'],
                    'currency': pm_data['currency'],
                    'requires_reference': pm_data['requires_reference'],
                    'account_details': pm_data['account_details'],
                },
            )

        self.stdout.write(self.style.SUCCESS(f"  * Formas de Pago en Moneda Principal y Moneda Cambiaria registrados con exito."))


    # Panel de Configuración General (sincroniza automáticamente BillingConfiguration)
    # def _seed_billing_configuration(self, company: Company):
    #     usd = Currency.objects.filter(company=company, code="USD").first()
    #     BillingConfiguration.objects.get_or_create(
    #         company=company,
    #         defaults={
    #             'grace_days': 6,
    #             'default_late_fee_percentage': Decimal('5.00'),
    #             'auto_apply_late_fees': True,
    #             'default_invoice_currency': usd,
    #         },
    #     )

    #     self.stdout.write(self.style.SUCCESS(f"  * Configuración global de cobranza registrada o actualizada con exito."))



    def _seed_company_settings(self, company: Company):
        usd = Currency.objects.filter(company=company, code="USD").first()
        CompanySettings.objects.get_or_create(
            company=company,
            defaults={
                'contract_expiration_policy': ContractExpirationPolicy.FIXED_YEAR_END,
                'default_contract_duration_months': 12,
                'auto_expire_contracts': True,
                'grace_days': 6,
                'default_late_fee_percentage': Decimal('0.00'),
                'auto_apply_late_fees': True,
                'default_currency': usd,
            },
        )

        self.stdout.write(self.style.SUCCESS(f"  * Configuración global por empresa, registrada o actualizada con exito."))
        
    # Categorías de Gastos / Egresos
    def _seed_expenses_categories(self, company: Company):
        expense_categories = [
            ('5101', 'Mantenimiento Preventivo', 'Revisiones periódicas de infraestructura, ascensores y equipos.'),
            ('5102', 'Reparaciones Correctivas', 'Reparaciones imprevistas de plomería, electricidad o albañilería.'),
            ('5103', 'Servicios Públicos', 'Facturas de electricidad, agua, aseo urbano y telecomunicaciones.'),
            ('5104', 'Vigilancia y Seguridad', 'Contratos de seguridad física y monitoreo.'),
            ('5105', 'Limpieza y Áreas Comunes', 'Insumos y servicios de limpieza de pasillos, fachadas y jardines.'),
            ('5106', 'Suministros y Ferretería', 'Materiales menores, bombillos, cerraduras y pintura.'),
            ('5107', 'Honorarios Profesionales', 'Servicios contables, legales, administrativos y auditoría.'),
            ('5108', 'Impuestos y Tasas Municipales', 'Patentes, derecho de frente y tributos locales.'),
        ]
        for code, name, desc in expense_categories:
            ExpenseCategory.objects.get_or_create(
                company=company,
                name=name,
                defaults={'code': code, 'description': desc},
            )

        self.stdout.write(self.style.SUCCESS(f"  * Categorías de Gastos / Egresos, registrados o actualizados con exito."))

