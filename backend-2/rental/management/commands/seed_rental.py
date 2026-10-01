from django.core.management.base import BaseCommand
from rental.models import CategoryOperations

class Command(BaseCommand):
    help = 'Carga de valores iniciales para las Operaciones de Arrendamiento'

    def handle(self, *args, **options):
        categories = [
            {'category': 'Arrendamiento', 'operation_type': 'INCOME'},
            {'category': 'Déposito', 'operation_type': 'INCOME'},
            {'category': 'Servicios', 'operation_type': 'INCOME'},
            {'category': 'Vigilancia', 'operation_type': 'INCOME'},
            {'category': 'Servicio de Vigilancia', 'operation_type': 'EXPENSES'},
        ]

        for cat in categories:
            obj, created = CategoryOperations.objects.get_or_create(
                category=cat['category'],
                defaults={'operation_type': cat['operation_type']}
            )
            if created:
                self.stdout.write(f"Categoria '{cat['category']}' creada.")

        self.stdout.write(self.style.SUCCESS('¡Categorías de rental cargadas!'))