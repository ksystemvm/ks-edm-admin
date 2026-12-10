# apps/companies/urls.py
from rest_framework.routers import DefaultRouter
from apps.register.views import (
    PersonViewSet,
    TenantViewSet,
    ProviderCategoryViewSet,
    ProviderViewSet
)

router = DefaultRouter()
router.register(r'persons', PersonViewSet, basename='person')
router.register(r'tenants', TenantViewSet, basename='tenant')
router.register(r'provider-categories', ProviderCategoryViewSet, basename='provider-category')
router.register(r'provider', ProviderViewSet, basename='provider')

urlpatterns = router.urls