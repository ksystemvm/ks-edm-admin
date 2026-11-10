# apps/core/management/commands/seed_company_defaults.py
from decimal import Decimal
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.companies.models import Company, CompanyMember, Currency, ExchangeRate
from apps.register.models import Person, Tenant, Provider, PersonTypes

# from apps.inventory.models import Warehouse
# from apps.accounting.models import Tax, TaxScope, TaxType
# from apps.products.models import (
#     MeasurementUnit,
#     MeasurementUnitDetail,
#     Category,
#     Brand,
#     CostingMethod,
# )


class Command(BaseCommand):
    help = (
        "Inicializa y sincroniza las configuraciones operativas estándar de una empresa: "
        "monedas, almacén principal, impuestos, unidades de medida, categorías y marcas."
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
                # self._seed_warehouses(company)
                # self._seed_taxes(company)
                # self._seed_measurement_units(company)
                # self._seed_categories_and_brands(company)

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


    # def _seed_warehouses(self, company: Company):
    #     """Garantiza el Almacén Principal obligatorio para recepciones y salidas físicas."""
    #     warehouse, created = Warehouse.objects.update_or_create(
    #         company=company,
    #         code='ALM-01',
    #         defaults={
    #             'name': 'Almacén Principal',
    #             'address': company.address or 'Depósito Central de Mercancías',
    #             'is_main': True,
    #             'is_active': True,
    #         }
    #     )
    #     status_txt = "creado" if created else "verificado"
    #     self.stdout.write(f"  [+] Almacén Principal '{warehouse.name}' ({warehouse.code}) {status_txt}.")

    # def _seed_taxes(self, company: Company):
    #     """Configura el catálogo tributario (IVA general, reducido, exento e IGTF)."""
    #     taxes_data = [
    #         {
    #             'code': 'IVA_16',
    #             'name': 'IVA General (16%)',
    #             'label': 'IVA (16%)',
    #             'tax_type': TaxType.PERCENTAGE,
    #             'rate': Decimal('16.0000'),
    #             'scope': TaxScope.BOTH,
    #             'is_tax_included': False,
    #             'is_default': True,
    #             'sales_account_code': '2.1.03.01.001',
    #             'purchase_account_code': '1.1.04.01.001',
    #         },
    #         {
    #             'code': 'IVA_8',
    #             'name': 'IVA Reducido (8%)',
    #             'label': 'IVA (8%)',
    #             'tax_type': TaxType.PERCENTAGE,
    #             'rate': Decimal('8.0000'),
    #             'scope': TaxScope.BOTH,
    #             'is_tax_included': False,
    #             'is_default': False,
    #             'sales_account_code': '2.1.03.01.002',
    #             'purchase_account_code': '1.1.04.01.002',
    #         },
    #         {
    #             'code': 'IVA_EXENTO',
    #             'name': 'Exento de IVA (0%)',
    #             'label': 'EXENTO',
    #             'tax_type': TaxType.PERCENTAGE,
    #             'rate': Decimal('0.0000'),
    #             'scope': TaxScope.BOTH,
    #             'is_tax_included': False,
    #             'is_default': False,
    #             'sales_account_code': None,
    #             'purchase_account_code': None,
    #         },
    #         {
    #             'code': 'IGTF_3',
    #             'name': 'Impuesto a Grandes Transacciones Financieras (3%)',
    #             'label': 'IGTF (3%)',
    #             'tax_type': TaxType.PERCENTAGE,
    #             'rate': Decimal('3.0000'),
    #             'scope': TaxScope.SALES,
    #             'is_tax_included': False,
    #             'is_default': False,
    #             'sales_account_code': '2.1.03.02.001',
    #             'purchase_account_code': None,
    #         },
    #     ]

    #     for item in taxes_data:
    #         Tax.objects.update_or_create(
    #             company=company,
    #             code=item['code'],
    #             defaults=item
    #         )
    #     self.stdout.write(f"  [+] {len(taxes_data)} Impuestos sincronizados (IVA 16% por defecto).")

    # def _seed_measurement_units(self, company: Company):
    #     """Siembra magnitudes base y sus presentaciones de conversión física."""
    #     catalog = [
    #         {
    #             'magnitude': 'Cantidad / Unidades',
    #             'base_name': 'Unidad',
    #             'base_symbol': 'und',
    #             'allow_decimals': False,
    #             'details': [
    #                 {'name': 'Unidad', 'symbol': 'und', 'factor': Decimal('1.000000')},
    #                 {'name': 'Docena', 'symbol': 'doc', 'factor': Decimal('12.000000')},
    #                 {'name': 'Media Docena', 'symbol': '6-pack', 'factor': Decimal('6.000000')},
    #                 {'name': 'Caja x 24', 'symbol': 'cja24', 'factor': Decimal('24.000000')},
    #                 {'name': 'Centena', 'symbol': 'cen', 'factor': Decimal('100.000000')},
    #                 {'name': 'Millar', 'symbol': 'mil', 'factor': Decimal('1000.000000')},
    #             ]
    #         },
    #         {
    #             'magnitude': 'Peso / Masa',
    #             'base_name': 'Kilogramo',
    #             'base_symbol': 'kg',
    #             'allow_decimals': True,
    #             'details': [
    #                 {'name': 'Kilogramo', 'symbol': 'kg', 'factor': Decimal('1.000000')},
    #                 {'name': 'Gramo', 'symbol': 'g', 'factor': Decimal('0.001000')},
    #                 {'name': 'Miligramo', 'symbol': 'mg', 'factor': Decimal('0.000001')},
    #                 {'name': 'Tonelada Métrica', 'symbol': 't', 'factor': Decimal('1000.000000')},
    #                 {'name': 'Libra', 'symbol': 'lb', 'factor': Decimal('0.453592')},
    #             ]
    #         },
    #         {
    #             'magnitude': 'Volumen / Líquidos',
    #             'base_name': 'Litro',
    #             'base_symbol': 'L',
    #             'allow_decimals': True,
    #             'details': [
    #                 {'name': 'Litro', 'symbol': 'L', 'factor': Decimal('1.000000')},
    #                 {'name': 'Mililitro', 'symbol': 'mL', 'factor': Decimal('0.001000')},
    #                 {'name': 'Metro Cúbico', 'symbol': 'm³', 'factor': Decimal('1000.000000')},
    #                 {'name': 'Galón (US)', 'symbol': 'gal', 'factor': Decimal('3.785412')},
    #             ]
    #         },
    #         {
    #             'magnitude': 'Longitud',
    #             'base_name': 'Metro',
    #             'base_symbol': 'm',
    #             'allow_decimals': True,
    #             'details': [
    #                 {'name': 'Metro', 'symbol': 'm', 'factor': Decimal('1.000000')},
    #                 {'name': 'Centímetro', 'symbol': 'cm', 'factor': Decimal('0.010000')},
    #                 {'name': 'Milímetro', 'symbol': 'mm', 'factor': Decimal('0.001000')},
    #                 {'name': 'Kilómetro', 'symbol': 'km', 'factor': Decimal('1000.000000')},
    #                 {'name': 'Pulgada', 'symbol': 'in', 'factor': Decimal('0.025400')},
    #             ]
    #         },
    #         {
    #             'magnitude': 'Servicio / Tiempo',
    #             'base_name': 'Hora',
    #             'base_symbol': 'h',
    #             'allow_decimals': True,
    #             'details': [
    #                 {'name': 'Hora', 'symbol': 'h', 'factor': Decimal('1.000000')},
    #                 {'name': 'Jornada (8 Horas)', 'symbol': 'jornada', 'factor': Decimal('8.000000')},
    #                 {'name': 'Día', 'symbol': 'día', 'factor': Decimal('24.000000')},
    #                 {'name': 'Servicio Global', 'symbol': 'srv', 'factor': Decimal('1.000000')},
    #             ]
    #         },
    #     ]

    #     total_base = 0
    #     total_details = 0

    #     for row in catalog:
    #         base_unit, _ = MeasurementUnit.objects.update_or_create(
    #             company=company,
    #             base_name=row['base_name'],
    #             defaults={
    #                 'magnitude_name': row['magnitude'],
    #                 'base_symbol': row['base_symbol'],
    #                 'allow_decimals': row['allow_decimals'],
    #             }
    #         )
    #         total_base += 1

    #         for detail in row['details']:
    #             MeasurementUnitDetail.objects.update_or_create(
    #                 company=company,
    #                 base_unit=base_unit,
    #                 name=detail['name'],
    #                 defaults={
    #                     'symbol': detail['symbol'],
    #                     'conversion_factor': detail['factor'],
    #                 }
    #             )
    #             total_details += 1

    #     self.stdout.write(
    #         f"  [+] Unidades de Medida: {total_base} magnitudes base y {total_details} presentaciones asociadas."
    #     )

    # def _seed_categories_and_brands(self, company: Company):
    #     """Crea la clasificación estándar requerida para registrar productos."""
    #     # Categorías operativas con su método de costeo contable
    #     default_categories = [
    #         {
    #             'name': 'Mercancía General',
    #             'description': 'Productos comerciales estándar para compra y venta.',
    #             'costing_method': CostingMethod.AVERAGE,
    #         },
    #         {
    #             'name': 'Materia Prima e Insumos',
    #             'description': 'Materiales e insumos para producción interna.',
    #             'costing_method': CostingMethod.AVERAGE,
    #         },
    #         {
    #             'name': 'Servicios',
    #             'description': 'Servicios profesionales, técnicos y mano de obra sin control físico de stock.',
    #             'costing_method': CostingMethod.CURRENT,
    #         },
    #     ]

    #     for cat_data in default_categories:
    #         Category.objects.update_or_create(
    #             company=company,
    #             name=cat_data['name'],
    #             defaults=cat_data
    #         )

    #     # Marca genérica estándar
    #     Brand.objects.update_or_create(
    #         company=company,
    #         name='Genérica / Sin Marca',
    #         defaults={'description': 'Marca por defecto para productos sin fabricante registrado.'}
    #     )

    #     self.stdout.write("  [+] Categorías maestras (Mercancía, Materia Prima, Servicios) y Marca base registradas.")



# 1. Crear una empresa inicial y sembrar todas sus configuraciones operativas
# python manage.py seed_company_defaults --create-default

# 2. Poblar una empresa existente específica indicando su ID
# python manage.py seed_company_defaults --company-id 1

# 3. Sincronizar o actualizar de forma idempotente todas las empresas activas
# python manage.py seed_company_defaults --all