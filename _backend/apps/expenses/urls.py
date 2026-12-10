from rest_framework.routers import DefaultRouter
from apps.expenses.views import (
    ExpenseCategoryViewSet,
    ExpensePaymentViewSet,
    ExpenseViewSet,
    MaintenanceOrderViewSet,
)

router = DefaultRouter()
router.register(r'categories', ExpenseCategoryViewSet, basename='expense-category')
router.register(r'maintenance-orders', MaintenanceOrderViewSet, basename='maintenance-order')
router.register(r'records', ExpenseViewSet, basename='expense')
router.register(r'payments', ExpensePaymentViewSet, basename='expense-payment')

urlpatterns = router.urls