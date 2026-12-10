from django.core.management.base import BaseCommand
from apps.core.models import Moneda
from apps.terceros.models import CategoriaBeneficiario
from apps.inmuebles.models import TipoPropiedad
from apps.contratos.models import TipoConcepto


class Command(BaseCommand):
    help = 'Crea los registros maestros predefinidos (Monedas, Tipos de Propiedad, Conceptos y Categorías).'

    def handle(self, *args, **options):
        monedas = [
            {'codigo': 'USD', 'nombre': 'Dólar Estadounidense', 'simbolo': '$', 'es_moneda_base': True},
            {'codigo': 'EUR', 'nombre': 'Euro', 'simbolo': '€', 'es_moneda_base': False},
            {'codigo': 'VES', 'nombre': 'Bolívar Digital', 'simbolo': 'Bs.', 'es_moneda_base': False},
            {'codigo': 'USDT', 'nombre': 'Tether USDT', 'simbolo': 'USDT', 'es_moneda_base': False},
        ]
        for m in monedas:
            Moneda.objects.update_or_create(codigo=m['codigo'], defaults=m)

        tipos_propiedad = [
            ('LOCAL', 'Inmueble con acceso a la calle o area comercial para atención al público'),
            ('STAND', 'Módulo comercial en pasillo o área común'),
            ('OFICINA', 'Espacio administrativo o corporativo'),
        ]
        for nombre, desc in tipos_propiedad:
            TipoPropiedad.objects.get_or_create(nombre=nombre, defaults={'descripcion': desc})

        tipos_concepto = [
            ('Arrendamiento', True, True),
            ('Servicios', True, False),
            ('Vigilancia', True, False),
        ]
        for nombre, predef, mora in tipos_concepto:
            TipoConcepto.objects.get_or_create(
                nombre=nombre,
                defaults={'es_predefinido': predef, 'aplica_mora_por_defecto': mora}
            )

        categorias_beneficiario = [
            'Proveedores de Insumos',
            'Servicios Públicos',
            'Servicios y Mantenimiento',
            'Administración Tributaria',
            'Propietarios',
        ]
        for cat in categorias_beneficiario:
            CategoriaBeneficiario.objects.get_or_create(nombre=cat)

        self.stdout.write(self.style.SUCCESS('Catálogos maestros inicializados correctamente.'))