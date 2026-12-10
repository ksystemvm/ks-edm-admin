from django.db import transaction
from django.utils import timezone
from apps.building.models import Price, PriceHistory


class PriceService:
    @staticmethod
    @transaction.atomic
    def update_price_with_history(price_instance, new_amount, new_currency=None, user=None, reason=None, effective_date=None):
        """
        Actualiza el precio actual y archiva el registro previo en PriceHistory.
        """
        today = effective_date or timezone.now().date()
        old_amount = price_instance.amount
        old_currency = price_instance.currency
        target_currency = new_currency or old_currency

        # Si el monto o la moneda no cambiaron, no se genera histórico innecesario
        if old_amount == new_amount and old_currency == target_currency:
            return price_instance

        # 1. Cerrar la vigencia del registro histórico activo anterior si existe
        PriceHistory.objects.filter(
            company=price_instance.company,
            property=price_instance.property,
            concept=price_instance.concept,
            valid_until__isnull=True
        ).update(valid_until=today)

        # 2. Crear el nuevo registro en el historial
        PriceHistory.objects.create(
            company=price_instance.company,
            property=price_instance.property,
            concept=price_instance.concept,
            currency=target_currency,
            old_amount=old_amount,
            new_amount=new_amount,
            valid_from=today,
            valid_until=None,
            changed_by=user,
            change_reason=reason
        )

        # 3. Actualizar la tabla operativa de Price
        price_instance.amount = new_amount
        price_instance.currency = target_currency
        price_instance.save(update_fields=['amount', 'currency', 'updated_at'])

        return price_instance