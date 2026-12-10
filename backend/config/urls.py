from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path('admin/', admin.site.urls),

    # Autenticación JWT
    path('api/auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Documentación OpenAPI / Swagger para Angular
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),

    # Módulos del Sistema
    path('api/core/', include('apps.core.urls')),
    path('api/terceros/', include('apps.terceros.urls')),
    path('api/inmuebles/', include('apps.inmuebles.urls')),
    path('api/contratos/', include('apps.contratos.urls')),
    path('api/finanzas/', include('apps.finanzas.urls')),
]

"""
Mapa de Endpoints Clave para el Frontend (Angular)Acción / MóduloMétodo y RutaPermisosLogin JWTPOST /api/auth/token/PúblicoPerfil y Rol ActualGET /api/core/me/AutenticadoSincronizar BCV + BinancePOST /api/core/tasas-cambio/sincronizar-automaticas/OPERADOR / ADMINDescargar Plantilla CSVGET /api/<app>/<recurso>/plantilla-csv/AutenticadoImportar CSV (Preview / Guardar)POST /api/<app>/<recurso>/importar-csv/OPERADOR / ADMINGenerar Cargos MensualesPOST /api/finanzas/periodos-cargo/generar-cargos/OPERADOR / ADMINExonerar Mora / PrórrogaPOST /api/finanzas/periodos-cargo/{id}/exonerar-mora/Exclusivo ADMINRegistrar Pago / GastoPOST /api/finanzas/movimientos/OPERADOR / ADMINAnular MovimientoPOST /api/finanzas/movimientos/{id}/anular/Exclusivo ADMINDashboard FinancieroGET /api/finanzas/dashboard/AutenticadoSwagger UIGET /api/docs/Autenticado
"""