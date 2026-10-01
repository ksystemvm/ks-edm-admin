from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from apps.authentication.models import UserRole

User = get_user_model()


class Command(BaseCommand):
    help = 'Crea un superusuario automáticamente con parámetros sin prompts.'

    def add_arguments(self, parser):
        parser.add_argument('--email', type=str, required=True, help='Correo del superusuario')
        parser.add_argument('--password', type=str, required=True, help='Contraseña del superusuario')
        parser.add_argument('--first-name', type=str, default='Admin', help='Nombre')
        parser.add_argument('--last-name', type=str, default='Sistema', help='Apellido')

    def handle(self, *args, **options):
        email = options['email']
        password = options['password']
        first_name = options['first_name']
        last_name = options['last_name']

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f"El usuario '{email}' ya existe."))
            return

        try:
            User.objects.create_superuser(
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                role=UserRole.ADMIN,
                is_email_verified=True
            )
            self.stdout.write(self.style.SUCCESS(f"✔ Superusuario '{email}' creado con éxito."))
        except Exception as e:
            raise CommandError(f"Error al crear el superusuario: {str(e)}")