# init_deploy.py
import os
import django
from django.core.management import call_command

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.production')
django.setup()

call_command('migrate', interactive=False)
call_command('collectstatic', interactive=False)
call_command('seed_company_defaults', all=True)
print("Despliegue inicializado con éxito.")