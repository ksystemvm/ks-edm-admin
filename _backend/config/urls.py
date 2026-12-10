from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView, 
    TokenRefreshView,
    TokenVerifyView
)

# Importación de la vista personalizada de JWT
from apps.authentication.views import CustomTokenObtainPairView

# Importación de ViewSets
# from apps.companies.views import CompanyViewSet, CurrencyViewSet, ExchangeRateViewSet
# from apps.authentication.views import UserViewSet
# from apps.register.views import PersonViewSet, TenantViewSet, ProviderViewSet
# from apps.building.views import BuildingViewSet, FloorViewSet, PropertyViewSet, PriceViewSet
# from apps.contracts.views import ContractViewSet
# from apps.billing.views import InvoiceViewSet, InvoiceDetailViewSet, PaymentViewSet

# Importación de ViewSets
from apps.authentication.views import (
    UserViewSet,
    UserRegisterView
)

app_version: str = settings.APP_VERSION if settings.APP_VERSION else "v1"

auth_router = DefaultRouter()

# Enrutamiento: Módulo Authentication
auth_router.register(r'users', UserViewSet, basename='user')

# # Enrutamiento: Módulo Companies
# router.register(r'companies', CompanyViewSet, basename='company')
# router.register(r'currencies', CurrencyViewSet, basename='currency')
# router.register(r'exchange-rates', ExchangeRateViewSet, basename='exchange-rate')

# # Enrutamiento: Módulo Authentication
# router.register(r'users', UserViewSet, basename='user')

# # Enrutamiento: Módulo Register
# router.register(r'people', PersonViewSet, basename='person')
# router.register(r'tenants', TenantViewSet, basename='tenant')
# router.register(r'providers', ProviderViewSet, basename='provider')

# # Enrutamiento: Módulo Building
# router.register(r'buildings', BuildingViewSet, basename='building')
# router.register(r'floors', FloorViewSet, basename='floor')
# router.register(r'properties', PropertyViewSet, basename='properties')
# router.register(r'prices', PriceViewSet, basename='price')

# # Enrutamiento: Módulo Contracts
# router.register(r'contracts', ContractViewSet, basename='contract')

# # Enrutamiento: Módulo Billing
# router.register(r'invoices', InvoiceViewSet, basename='invoice')
# router.register(r'invoice-details', InvoiceDetailViewSet, basename='invoice-detail')
# router.register(r'payments', PaymentViewSet, basename='payment')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api-auth/', include('rest_framework.urls')),  # Interfaz navegable DRF

    path(f"api/{app_version}/auth/login/", CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path(f"api/{app_version}/auth/token/refresh/", TokenRefreshView.as_view(), name='token_refresh'),
    path(f"api/{app_version}/auth/verify/", TokenVerifyView.as_view(), name='token_verify'),

    path(f"api/{app_version}/auth/", include((auth_router.urls, 'auth'), namespace='auth')),
    path(f"api/{app_version}/companies/", include(('apps.companies.urls', 'companies_urls'), namespace='companies')),  
    path(f"api/{app_version}/register/", include(('apps.register.urls', 'register'), namespace='register')),  
    path(f"api/{app_version}/building/", include(('apps.building.urls', 'building'), namespace='building')),
    path(f"api/{app_version}/contracts/", include(('apps.contracts.urls', 'contracts'), namespace='contracts')),
    path(f"api/{app_version}/billing/", include(('apps.billing.urls', 'billing'), namespace='billing')),
    path(f"api/{app_version}/expenses/", include(('apps.expenses.urls', 'expenses'), namespace='expenses')),
    path(f"api/{app_version}/reports/", include(('apps.reports.urls', 'reports'), namespace='reports')),

]

# Registrar la documentación Swagger solo para entorno de desarrollo
if settings.DEBUG:
    from drf_spectacular.views import (
        SpectacularAPIView,
        SpectacularRedocView,
        SpectacularSwaggerView
    )

    urlpatterns += [
        # Rutas de Documentación OpenAPI / Swagger
        path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
        # Interfaz Swagger UI
        path('api/docs/swagger/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
        # Interfaz Redoc (Alternativa visual más limpia)
        path('api/docs/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    ]


# from django.contrib import admin
# from django.urls import path, include
# from django.conf import settings
# from django.conf.urls.static import static
# from rest_framework.routers import DefaultRouter

# # from apps.catalog.views import PublicCatalogListView
# # from apps.inventory.views import CategoryViewSet, ProductViewSet, UnitOfMeasureViewSet
# # from apps.purchases.views import PurchaseOrderViewSet, SupplierViewSet
# # from apps.reports.views import FiscalInventoryReportView, PurchasesSummaryReportView, SalesSummaryReportView
# # from apps.sales.views import CustomerViewSet, SaleOrderViewSet

# # Enrutador para los módulos administrativos API

# # router = DefaultRouter()
# # Inventario
# # router.register(r"inventory/categories", CategoryViewSet, basename="category")
# # router.register(r"inventory/units", UnitOfMeasureViewSet, basename="unit-of-measure")
# # router.register(r"inventory/products", ProductViewSet, basename="product")
# # Ventas
# # router.register(r"sales/customers", CustomerViewSet, basename="customer")
# # router.register(r"sales/orders", SaleOrderViewSet, basename="sale-order")
# # Compras
# # router.register(r"purchases/suppliers", SupplierViewSet, basename="supplier")
# # router.register(r"purchases/orders", PurchaseOrderViewSet, basename="purchase-order")

# urlpatterns = [
#     path("admin/", admin.site.urls),
#     # Autenticación y Perfil
#     path("api/auth/", include("authentication.urls")),
#     # Catálogo público
#     # path("api/catalog/products/", PublicCatalogListView.as_view(), name="public_catalog"),
#     # Reportes e Informes
#     # path("api/reports/fiscal-inventory/", FiscalInventoryReportView.as_view(), name="report_fiscal_inventory"),
#     # path("api/reports/sales-summary/", SalesSummaryReportView.as_view(), name="report_sales_summary"),
#     # path("api/reports/purchases-summary/", PurchasesSummaryReportView.as_view(), name="report_purchases_summary"),
#     # Módulos Administrativos
#     # path("api/", include(router.urls)),
# ]

# # Servir archivos multimedia en desarrollo
# if settings.DEBUG:
#     urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)