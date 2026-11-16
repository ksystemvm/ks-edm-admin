from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.companies.models import Company
from apps.billing.services import BillingChargeService, BillingConfigurationService
from apps.contracts.tasks import expire_overdue_contracts_task
from apps.expenses.tasks import mark_overdue_expenses_task


class Command(BaseCommand):
    help = "Ejecuta las tareas programadas diarias y mensuales (diseñado para Cron Jobs de cPanel)."

    def handle(self, *args, **options):
        today = timezone.localdate()
        current_period = today.strftime('%Y-%m')
        self.stdout.write(f"[{timezone.now():%Y-%m-%d %H:%M}] Iniciando tareas programadas...")

        # 1. Vencimiento diario de contratos y cuentas por pagar
        contracts_res = expire_overdue_contracts_task()
        expenses_res = mark_overdue_expenses_task()
        self.stdout.write(f"Contratos vencidos: {contracts_res}")
        self.stdout.write(f"Gastos vencidos: {expenses_res}")

        # 2. Generación de cargos mensuales (si es día 1 del mes, es idempotente) y mora diaria
        for company in Company.objects.filter(is_active=True):
            if today.day == 1:
                charges_res = BillingChargeService.generate_monthly_charges(
                    company=company, period=current_period
                )
                self.stdout.write(f"[{company.name}] Cargos {current_period}: {charges_res}")

            config = BillingConfigurationService.get_or_create_config(company)
            if config.auto_apply_late_fees:
                late_res = BillingChargeService.apply_overdue_late_fees(company=company)
                self.stdout.write(f"[{company.name}] Mora diaria: {late_res}")

        self.stdout.write(self.style.SUCCESS("Tareas programadas finalizadas correctamente."))