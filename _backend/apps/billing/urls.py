from rest_framework.routers import DefaultRouter
from apps.billing.views import (
    BillingChargeViewSet,
    BillingConfigurationViewSet,
    InvoiceViewSet,
    PaymentMethodViewSet,
    PaymentOrderViewSet,
    TaxViewSet,
)

router = DefaultRouter()
router.register(r'config', BillingConfigurationViewSet, basename='billing-config')
router.register(r'taxes', TaxViewSet, basename='tax')
router.register(r'payment-methods', PaymentMethodViewSet, basename='payment-method')
router.register(r'charges', BillingChargeViewSet, basename='billing-charge')
router.register(r'payment-orders', PaymentOrderViewSet, basename='payment-order')
router.register(r'invoices', InvoiceViewSet, basename='invoice')

urlpatterns = router.urls