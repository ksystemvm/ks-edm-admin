# apps/companies/urls.py
from rest_framework.routers import DefaultRouter
from apps.companies.views import (
    CompanyViewSet,
    CompanyMemberViewSet,
    CurrencyViewSet,
    ExchangeRateViewSet,
)

router = DefaultRouter()
router.register(r'companies', CompanyViewSet, basename='company')
router.register(r'members', CompanyMemberViewSet, basename='company-member')
router.register(r'currencies', CurrencyViewSet, basename='currency')
router.register(r'exchange-rates', ExchangeRateViewSet, basename='exchange-rate')

urlpatterns = router.urls