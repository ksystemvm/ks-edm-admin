from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.finanzas.views import PeriodoCargoViewSet, MovimientoViewSet, DashboardFinancieroView

router = DefaultRouter()
router.register(r'periodos-cargo', PeriodoCargoViewSet)
router.register(r'movimientos', MovimientoViewSet)

urlpatterns = [
    path('dashboard/', DashboardFinancieroView.as_view(), name='dashboard-financiero'),
    path('', include(router.urls)),
]