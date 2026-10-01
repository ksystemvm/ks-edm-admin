from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    CountryViewSet, StateViewSet, PersonViewSet, TenantViewSet, 
    CurrencyViewSet, ExchangeViewSet,
    BuildingViewSet,
    FloorViewSet, PropertyViewSet, CurrencyViewSet, PriceViewSet
)
from .views import mock_users_view

router = DefaultRouter()

# Registros primarios
router.register(r'country', CountryViewSet, basename="country")
router.register(r'state', StateViewSet, basename="state")

# Personas y Entidades
router.register(r'person', PersonViewSet, basename="person")
router.register(r'tenant', TenantViewSet, basename="tenant")

# Inmuebles
router.register(r'buildings', BuildingViewSet, basename="building")
router.register(r'floors', FloorViewSet, basename="floor")
router.register(r'properties', PropertyViewSet, basename="property")
router.register(r'prices', PriceViewSet, basename="price")

# Configuración
router.register(r'currency', CurrencyViewSet, basename="currency")
router.register(r'exchange', CurrencyViewSet, basename="exchange")

urlpatterns = [
    path('', include(router.urls)),
    path('users/', mock_users_view, name='mock-users')
]