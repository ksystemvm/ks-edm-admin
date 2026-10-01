from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter

# from apps.catalog.views import PublicCatalogListView
# from apps.inventory.views import CategoryViewSet, ProductViewSet, UnitOfMeasureViewSet
# from apps.purchases.views import PurchaseOrderViewSet, SupplierViewSet
# from apps.reports.views import FiscalInventoryReportView, PurchasesSummaryReportView, SalesSummaryReportView
# from apps.sales.views import CustomerViewSet, SaleOrderViewSet

# Enrutador para los módulos administrativos API

# router = DefaultRouter()
# Inventario
# router.register(r"inventory/categories", CategoryViewSet, basename="category")
# router.register(r"inventory/units", UnitOfMeasureViewSet, basename="unit-of-measure")
# router.register(r"inventory/products", ProductViewSet, basename="product")
# Ventas
# router.register(r"sales/customers", CustomerViewSet, basename="customer")
# router.register(r"sales/orders", SaleOrderViewSet, basename="sale-order")
# Compras
# router.register(r"purchases/suppliers", SupplierViewSet, basename="supplier")
# router.register(r"purchases/orders", PurchaseOrderViewSet, basename="purchase-order")

urlpatterns = [
    path("admin/", admin.site.urls),
    # Autenticación y Perfil
    path("api/auth/", include("authentication.urls")),
    # Catálogo público
    # path("api/catalog/products/", PublicCatalogListView.as_view(), name="public_catalog"),
    # Reportes e Informes
    # path("api/reports/fiscal-inventory/", FiscalInventoryReportView.as_view(), name="report_fiscal_inventory"),
    # path("api/reports/sales-summary/", SalesSummaryReportView.as_view(), name="report_sales_summary"),
    # path("api/reports/purchases-summary/", PurchasesSummaryReportView.as_view(), name="report_purchases_summary"),
    # Módulos Administrativos
    # path("api/", include(router.urls)),
]

# Servir archivos multimedia en desarrollo
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)