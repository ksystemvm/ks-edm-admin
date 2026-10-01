from django.core.management.base import BaseCommand
from register.models import Country, Currency, Floor

class Command(BaseCommand):
    help = 'Carga valores iniciales predefinidos'

    def handle(self, *args, **options):
        # Crear Países
        countries = [
            {'name': 'Venezuela', 'code': 'VE'},
            {'name': 'Estados Unidos', 'code': 'US'}
        ]
        for c in countries:
            Country.objects.get_or_create(name=c['name'], defaults={'code': c['code']})

        # Crear Monedas
        currencies = [
            {'name': 'Dólar US', 'code': 'USD', 'symbol': '$', 'position': 'LEFT'},
            {'name': 'Euro', 'code': 'EUR', 'symbol': '€', 'position': 'LEFT'},
            {'name': 'Bolívar VE', 'code': 'VES', 'symbol': 'Bs', 'position': 'LEFT'},
        ]
        for curr in currencies:
            Currency.objects.get_or_create(code=curr['code'], defaults=curr)

        # Crear Pisos
        Floor.objects.get_or_create(
            number='PB',
            defaults={'code': 'PB', 'name': 'Planta Baja'}
        )
        for i in range(1, 3):
            Floor.objects.get_or_create(
                number=str(i),
                defaults={'code': f"P{i}", 'name': f"Piso {i}"}
            )

        self.stdout.write(self.style.SUCCESS('¡Datos iniciales cargados con éxito!'))