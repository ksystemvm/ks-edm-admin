from celery import shared_task
from django.db import transaction
from django.utils import timezone

from apps.companies.models import Company, CompanySettings
from apps.building.models import PropertyStatus
from apps.contracts.models import Contract, ContractStatus


@shared_task
def expire_overdue_contracts_task():
    """
    Marca como EXPIRED los contratos cuya fecha de finalización ya pasó (end_date anterior a hoy)
    en empresas con auto_expire_contracts=True, y libera la propiedad si no posee otro contrato activo.
    """
    today = timezone.now().date()
    summary = []

    for company in Company.objects.filter(is_active=True):
        settings_obj, _ = CompanySettings.objects.get_or_create(company=company)
        if not settings_obj.auto_expire_contracts:
            continue

        expired_qs = Contract.objects.select_related('property_unit').filter(
            company=company,
            status=ContractStatus.ACTIVE,
            end_date__lt=today,
        )

        count = 0
        for contract in expired_qs:
            with transaction.atomic():
                contract.status = ContractStatus.EXPIRED
                contract.save(update_fields=['status', 'updated_at'])

                has_other_active = Contract.objects.filter(
                    company=company,
                    property_unit=contract.property_unit,
                    status=ContractStatus.ACTIVE,
                ).exclude(pk=contract.pk).exists()

                if not has_other_active and contract.property_unit.status == PropertyStatus.RENTED:
                    contract.property_unit.status = PropertyStatus.AVAILABLE
                    contract.property_unit.save(update_fields=['status', 'updated_at'])

                count += 1

        summary.append({'company': company.name, 'contracts_expired': count})
    return summary