from celery import shared_task
from django.utils import timezone
from apps.companies.models import Company
from apps.billing.services import BillingChargeService, BillingConfigurationService


@shared_task
def generate_all_companies_monthly_charges_task(period: str | None = None):
    """Genera los cargos mensuales del período actual (AAAA-MM) para todas las empresas activas."""
    target_period = period or timezone.now().strftime('%Y-%m')
    results = []
    for company in Company.objects.filter(is_active=True):
        res = BillingChargeService.generate_monthly_charges(company=company, period=target_period)
        results.append({'company': company.name, **res})
    return results


@shared_task
def apply_all_companies_late_fees_task():
    """Evalúa diariamente los cargos vencidos (> 6 días de gracia) y aplica el porcentaje de mora."""
    results = []
    for company in Company.objects.filter(is_active=True):
        config = BillingConfigurationService.get_or_create_config(company)
        if config.auto_apply_late_fees:
            res = BillingChargeService.apply_overdue_late_fees(company=company)
            results.append({'company': company.name, **res})
    return results