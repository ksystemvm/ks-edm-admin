from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from apps.core.models import UserRoles

User = get_user_model()


class Command(BaseCommand):
    help = 'Crea un superusuario automáticamente con parámetros sin prompts.'

    def add_arguments(self, parser):
        parser.add_argument('--username', type=str, required=True, help='Usuario')
        parser.add_argument('--email', type=str, required=True, help='Correo Electrónico')
        parser.add_argument('--password', type=str, required=True, help='Contraseña')
        parser.add_argument('--first-name', type=str, default='', help='Nombre(s)')
        parser.add_argument('--last-name', type=str, default='', help='Apellido(s)')

    def handle(self, *args, **options):
        username = options['username']
        email = options['email']
        password = options['password']
        first_name = options['first_name']
        last_name = options['last_name']
        role = UserRoles.ADMIN

        if User.objects.filter(username=username).exists():
            loaduser = User.objects.filter(username=username).first()
            self.stdout.write(self.style.WARNING(f"El usuario '{loaduser.username}' ya existe."))
            return

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f"El correo electrónico '{email}' ya se encuentra en uso por otro usuario."))
            return

        try:
            user = User.objects.create_superuser(
                username=username,
                email=email,
                first_name=first_name,
                last_name=last_name,
                is_active=True,
                is_superuser=True,
                role=role
            )
            user.set_password(password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f"✔ Superusuario '{email}' creado con éxito."))
        except Exception as e:
            raise CommandError(f"Error al crear el superusuario: {str(e)}")


# python manage.py create_admin_superuser --username ksystem --email ksystem.vm@gmail.com --password 123456789


# # 1. Aplicar migraciones en el backend
# python manage.py makemigrations
# python manage.py migrate

# # 2. Sembrar la empresa por defecto, almacén principal, monedas, unidades e impuestos
# python manage.py seed_company_defaults --create-default

# # 3. Crear el superusuario de acceso (si aún no lo tienes)
# python manage.py createsuperuser

# # 4. Iniciar el servidor backend (puerto 8000 por defecto)
# python manage.py runserver