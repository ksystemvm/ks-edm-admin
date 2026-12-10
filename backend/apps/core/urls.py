from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.core.views import PerfilActualView, UsuarioViewSet, MonedaViewSet, TasaCambioViewSet

router = DefaultRouter()
router.register(r'usuarios', UsuarioViewSet)
router.register(r'monedas', MonedaViewSet)
router.register(r'tasas-cambio', TasaCambioViewSet)

urlpatterns = [
    path('me/', PerfilActualView.as_view(), name='perfil-actual'),
    path('', include(router.urls)),
]