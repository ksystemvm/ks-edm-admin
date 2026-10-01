from rest_framework import serializers
from apps.companies.models import Company, Currency, ExchangeRate


class CurrencySerializer(serializers.ModelSerializer):
    """Serializador para la gestión del catálogo de monedas."""

    class Meta:
        model = Currency
        fields = ["id", "name", "iso", "symbol", "symbol_position"]


class ExchangeRateSerializer(serializers.ModelSerializer):
    """Serializador para consultar y registrar tasas de cambio por empresa."""

    currency_base_iso = serializers.ReadOnlyField(source="currency_base.iso")
    currency_exchange_iso = serializers.ReadOnlyField(source="currency_exchange.iso")

    class Meta:
        model = ExchangeRate
        fields = [
            "id",
            "company",
            "currency_base",
            "currency_base_iso",
            "currency_exchange",
            "currency_exchange_iso",
            "date",
            "rate",
        ]
        read_only_fields = ["company"]

class CompanySerializer(serializers.ModelSerializer):
    """Serializardor para consultar y registrar una empresa"""

    class Meta:
        model = Company
        fields = [
            "name",
            "tax_id",
            "email",
            "phone",
            "address",
            "is_active",
            "currency"
        ]