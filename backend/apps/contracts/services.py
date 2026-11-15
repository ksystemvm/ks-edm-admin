from datetime import date
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from apps.building.models import Price, PropertyStatus
from apps.building.services import PriceService
from apps.contracts.models import Contract, ContractFee, ContractStatus


class ContractService:
    @staticmethod
    @transaction.atomic
    def create_or_update_contract_with_prices(
        *,
        company,
        tenant,
        property_unit,
        start_date: date,
        fees_data: list[dict] | None = None,
        security_deposit=0,
        security_deposit_currency=None,
        security_deposit_paid=False,
        terms_and_conditions=None,
        status=ContractStatus.ACTIVE,
        user=None,
        renewed_from=None,
        price_change_reason="Actualización de canon al formalizar contrato",
    ) -> Contract:
        """
        1. Crea el contrato fijando end_date al 31 de diciembre y generando el correlativo AAAA/MM/0001.
        2. Si no se envían tarifas personalizadas, carga las tarifas vigentes de la propiedad.
        3. Si se modifican montos o monedas respecto a los precios actuales de la propiedad,
           actualiza Price y registra la auditoría en PriceHistory.
        """
        contract = Contract(
            company=company,
            tenant=tenant,
            property_unit=property_unit,
            renewed_from=renewed_from,
            start_date=start_date,
            security_deposit=security_deposit,
            security_deposit_currency=security_deposit_currency,
            security_deposit_paid=security_deposit_paid,
            terms_and_conditions=terms_and_conditions,
            status=status,
            created_by=user,
        )
        contract.full_clean()
        contract.save()

        # Precios actuales configurados en la propiedad
        current_prices = {
            p.concept: p
            for p in Price.objects.filter(company=company, property=property_unit, is_active=True)
        }

        # Si el usuario no envió modificaciones, heredar directamente los precios actuales del inmueble
        if not fees_data:
            for price in current_prices.values():
                ContractFee.objects.create(
                    company=company,
                    contract=contract,
                    concept=price.concept,
                    currency=price.currency,
                    amount=price.amount,
                    is_percentage=price.is_percentage,
                )
        else:
            for item in fees_data:
                concept = item['concept']
                new_amount = item['amount']
                new_currency = item['currency']
                is_percentage = item.get('is_percentage', False)

                # Guardar la tarifa pactada en el contrato
                ContractFee.objects.create(
                    company=company,
                    contract=contract,
                    concept=concept,
                    currency=new_currency,
                    amount=new_amount,
                    is_percentage=is_percentage,
                )

                # Sincronizar con Price y PriceHistory si hubo modificación
                existing_price = current_prices.get(concept)
                if existing_price:
                    if existing_price.amount != new_amount or existing_price.currency_id != new_currency.id:
                        PriceService.update_price_with_history(
                            price_instance=existing_price,
                            new_amount=new_amount,
                            new_currency=new_currency,
                            user=user,
                            reason=price_change_reason,
                            effective_date=start_date,
                        )
                else:
                    # Si la propiedad no tenía ese concepto configurado aún, se crea
                    Price.objects.create(
                        company=company,
                        property=property_unit,
                        concept=concept,
                        currency=new_currency,
                        amount=new_amount,
                        is_percentage=is_percentage,
                    )

        # Marcar propiedad como alquilada si el contrato entra en vigencia hoy
        today = timezone.now().date()
        if contract.status == ContractStatus.ACTIVE and contract.start_date <= today <= contract.end_date:
            property_unit.status = PropertyStatus.RENTED
            property_unit.save(update_fields=['status', 'updated_at'])

        return contract

    @staticmethod
    @transaction.atomic
    def renew_contract(
        *,
        previous_contract: Contract,
        new_start_date: date,
        fees_data: list[dict] | None = None,
        user=None,
        terms_and_conditions=None,
    ) -> Contract:
        """
        Acción manual de renovación: genera un nuevo contrato vinculado al anterior,
        con vencimiento al 31 de diciembre del año de new_start_date.
        """
        if previous_contract.status == ContractStatus.TERMINATED:
            raise ValidationError("No se puede renovar un contrato que fue revocado por incumplimiento.")

        # Si el contrato anterior ya superó su fecha de fin, marcarlo como VENCIDO
        if previous_contract.end_date < new_start_date and previous_contract.status == ContractStatus.ACTIVE:
            previous_contract.status = ContractStatus.EXPIRED
            previous_contract.save(update_fields=['status', 'updated_at'])

        # Si no se envían nuevas tarifas, tomar las del contrato anterior (o las actuales de la propiedad)
        if fees_data is None:
            fees_data = [
                {
                    'concept': fee.concept,
                    'currency': fee.currency,
                    'amount': fee.amount,
                    'is_percentage': fee.is_percentage,
                }
                for fee in previous_contract.fees.all()
            ]

        return ContractService.create_or_update_contract_with_prices(
            company=previous_contract.company,
            tenant=previous_contract.tenant,
            property_unit=previous_contract.property_unit,
            start_date=new_start_date,
            fees_data=fees_data,
            security_deposit=previous_contract.security_deposit,
            security_deposit_currency=previous_contract.security_deposit_currency,
            security_deposit_paid=previous_contract.security_deposit_paid,
            terms_and_conditions=terms_and_conditions or previous_contract.terms_and_conditions,
            status=ContractStatus.ACTIVE,
            user=user,
            renewed_from=previous_contract,
            price_change_reason=f"Ajuste de tarifa en renovación de contrato #{previous_contract.contract_number}",
        )

    @staticmethod
    @transaction.atomic
    def revoke_contract(*, contract: Contract, user, reason: str) -> Contract:
        """
        Revocación por incumplimiento de cláusulas.
        La vista/endpoint debe protegerse con permission_classes = [IsCompanyAdmin]
        (permite Administradores de la empresa y Superusuarios).
        """
        if contract.status not in [ContractStatus.ACTIVE, ContractStatus.DRAFT]:
            raise ValidationError("Solo se pueden revocar contratos activos o en borrador.")

        if not reason or not reason.strip():
            raise ValidationError("Debe especificar el motivo o cláusula incumplida para revocar el contrato.")

        contract.status = ContractStatus.TERMINATED
        contract.terminated_by = user
        contract.terminated_at = timezone.now()
        contract.termination_reason = reason.strip()
        contract.save(update_fields=[
            'status', 'terminated_by', 'terminated_at', 'termination_reason', 'updated_at'
        ])

        # Liberar la propiedad si no tiene otro contrato activo vigente
        has_other_active = Contract.objects.filter(
            company=contract.company,
            property_unit=contract.property_unit,
            status=ContractStatus.ACTIVE,
        ).exclude(pk=contract.pk).exists()

        if not has_other_active:
            contract.property_unit.status = PropertyStatus.AVAILABLE
            contract.property_unit.save(update_fields=['status', 'updated_at'])

        return contract