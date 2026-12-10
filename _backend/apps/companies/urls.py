# apps/companies/urls.py
from rest_framework.routers import DefaultRouter
from apps.companies.views import (
    CompanyViewSet,
    CompanyMemberViewSet,
    CurrencyViewSet,
    ExchangeRateViewSet,
    CompanySettingsViewSet,
)

router = DefaultRouter()
router.register(r'company', CompanyViewSet, basename='company')
router.register(r'members', CompanyMemberViewSet, basename='company-members')
router.register(r'currencies', CurrencyViewSet, basename='currency')
router.register(r'exchange-rates', ExchangeRateViewSet, basename='exchange-rate')
router.register(r'settings', CompanySettingsViewSet, basename='company-settings')

urlpatterns = router.urls