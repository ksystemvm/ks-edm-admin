# apps/companies/signals.py
from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.management import call_command
from apps.companies.models import Company


@receiver(post_save, sender=Company)
def initialize_company_defaults(sender, instance, created, **kwargs):
    """Siembra automáticamente todas las configuraciones base al registrar una empresa."""
    if created:
        transaction.on_commit(
            lambda: call_command('seed_company_defaults', company_id=instance.id)
        )


# 1. Crear una empresa inicial y sembrar todas sus configuraciones operativas
# python manage.py seed_company_defaults --create-default

# 2. Poblar una empresa existente específica indicando su ID
# python manage.py seed_company_defaults --company-id 1

# 3. Sincronizar o actualizar de forma idempotente todas las empresas activas
# python manage.py seed_company_defaults --all