from rest_framework import serializers
from apps.companies.models import Company, Currency, ExchangeRate


class CurrencySerializer(serializers.ModelSerializer):
    """Serializer para el modelo Currency (Monedas)."""
    class Meta:
        model = Currency
        fields = ['id', 'code', 'name', 'symbol', 'is_base', 'is_active']


class CompanySerializer(serializers.ModelSerializer):
    """Serializer para el modelo Company (Empresas)."""
    class Meta:
        model = Company
        fields = [
            'id', 'name', 'tax_id', 'address', 'phone', 
            'email', 'logo', 'is_active', 'created_at'
        ]
        read_only_fields = ['created_at']


class ExchangeRateSerializer(serializers.ModelSerializer):
    """Serializer para el modelo ExchangeRate (Tasas de Cambio)."""
    from_currency_code = serializers.ReadOnlyField(source='from_currency.code')
    to_currency_code = serializers.ReadOnlyField(source='to_currency.code')

    class Meta:
        model = ExchangeRate
        fields = [
            'id', 'company', 'from_currency', 'from_currency_code',
            'to_currency', 'to_currency_code', 'rate', 'date'
        ]

    def validate(self, attrs):
        """Validación para evitar registrar tasa de cambio entre la misma moneda."""
        if attrs.get('from_currency') == attrs.get('to_currency'):
            raise serializers.ValidationError(
                {"currency_error": "La moneda de origen y la moneda de destino no pueden ser iguales."}
            )
        return attrs

# from rest_framework import serializers
# from apps.companies.models import Company, Currency, ExchangeRate


# class CurrencySerializer(serializers.ModelSerializer):
#     """Serializador para la gestión del catálogo de monedas."""

#     class Meta:
#         model = Currency
#         fields = ["id", "name", "iso", "symbol", "symbol_position"]


# class ExchangeRateSerializer(serializers.ModelSerializer):
#     """Serializador para consultar y registrar tasas de cambio por empresa."""

#     currency_base_iso = serializers.ReadOnlyField(source="currency_base.iso")
#     currency_exchange_iso = serializers.ReadOnlyField(source="currency_exchange.iso")

#     class Meta:
#         model = ExchangeRate
#         fields = [
#             "id",
#             "company",
#             "currency_base",
#             "currency_base_iso",
#             "currency_exchange",
#             "currency_exchange_iso",
#             "date",
#             "rate",
#         ]
#         read_only_fields = ["company"]

# class CompanySerializer(serializers.ModelSerializer):
#     """Serializardor para consultar y registrar una empresa"""

#     class Meta:
#         model = Company
#         fields = [
#             "name",
#             "tax_id",
#             "email",
#             "phone",
#             "address",
#             "is_active",
#             "currency"
#         ]