from rest_framework import viewsets, permissions
from apps.companies.models import Company, Currency, ExchangeRate
from apps.companies.serializers import (
    CompanySerializer, CurrencySerializer, ExchangeRateSerializer
)


class CurrencyViewSet(viewsets.ModelViewSet):
    """ViewSet para consultar y administrar las monedas soportadas."""
    queryset = Currency.objects.all()
    serializer_class = CurrencySerializer
    permission_classes = [permissions.IsAuthenticated]


class CompanyViewSet(viewsets.ModelViewSet):
    """ViewSet para consultar y administrar las empresas del sistema."""
    queryset = Company.objects.all()
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]


class ExchangeRateViewSet(viewsets.ModelViewSet):
    """ViewSet para consultar el historial de tasas de cambio."""
    queryset = ExchangeRate.objects.select_related('from_currency', 'to_currency', 'company').all()
    serializer_class = ExchangeRateSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['company', 'from_currency', 'to_currency']