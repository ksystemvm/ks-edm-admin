from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional, Union
from django.utils import timezone
from .models import Company, Currency, ExchangeRate


@dataclass(frozen=True)
class ConversionResult:
  """Objeto inmutable que almacena el desglose de la conversión realizada."""

  original_amount: Decimal
  converted_amount: Decimal
  rate_used: Decimal
  from_currency: Currency
  to_currency: Currency
  date: timezone.datetime.date


class CurrencyConverterService:
    """Servicio de dominio para realizar conversiones de divisas dentro de una empresa."""

    def __init__(self, company: Company):
        self.company = company

    def _resolve_currency(self, currency: Union[Currency, str]) -> Currency:
        """Asegura que el parámetro sea una instancia de Currency perteneciente a la empresa."""
        if isinstance(currency, Currency):
            if currency.company_id != self.company.id:
                raise ValueError(
                    f'La moneda {currency.code} no pertenece a {self.company.name}.'
                )
            return currency

        if isinstance(currency, str):
            try:
                return self.company.currencies.get(code=currency.upper())
            except Currency.DoesNotExist:
                raise ValueError(
                    f'La moneda con código "{currency}" no está registrada para'
                    f' {self.company.name}.'
                )

        raise TypeError('currency debe ser una instancia de Currency o un str (código ISO).')

    def convert(
        self,
        amount: Union[Decimal, float, int, str],
        from_currency: Union[Currency, str],
        to_currency: Union[Currency, str],
        on_date: Optional[timezone.datetime.date] = None,
        decimal_places: int = 2,
    ) -> ConversionResult:
        """Convierte un monto entre dos monedas en una fecha determinada.

        :param amount: Valor numérico a convertir.
        :param from_currency: Moneda o código ISO origen (ej. 'USD' o
        Currency.objects.get(...)).
        :param to_currency: Moneda o código ISO destino.
        :param on_date: Fecha de la tasa (por defecto la fecha actual).
        :param decimal_places: Decimales de redondeo final (por defecto 2).
        :return: ConversionResult con el detalle del cálculo.
        """
        if not isinstance(amount, Decimal):
            amount = Decimal(str(amount))

        from_curr_obj = self._resolve_currency(from_currency)
        to_curr_obj = self._resolve_currency(to_currency)

        conversion_date = on_date or timezone.localdate()

        rate = ExchangeRate.objects.get_rate(
            company=self.company,
            from_currency=from_curr_obj,
            to_currency=to_curr_obj,
            on_date=conversion_date,
        )

        raw_converted = amount * rate
        quantize_format = Decimal('10') ** -decimal_places
        final_amount = raw_converted.quantize(
            quantize_format, rounding=ROUND_HALF_UP
        )

        return ConversionResult(
            original_amount=amount,
            converted_amount=final_amount,
            rate_used=rate,
            from_currency=from_curr_obj,
            to_currency=to_curr_obj,
            date=conversion_date,
        )


def convert_currency(
    company: Company,
    amount: Union[Decimal, float, int, str],
    from_currency: Union[Currency, str],
    to_currency: Union[Currency, str],
    on_date: Optional[timezone.datetime.date] = None,
    decimal_places: int = 4,
) -> Decimal:
    """Función helper simplificada para obtener directamente el monto convertido."""
    service = CurrencyConverterService(company)
    result = service.convert(
        amount, from_currency, to_currency, on_date, decimal_places
    )
    return result.converted_amount