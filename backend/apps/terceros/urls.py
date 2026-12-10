from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.terceros.views import (
    ContactoViewSet, ClienteViewSet, CategoriaBeneficiarioViewSet, BeneficiarioViewSet
)

router = DefaultRouter()
router.register(r'contactos', ContactoViewSet)
router.register(r'clientes', ClienteViewSet)
router.register(r'categorias-beneficiarios', CategoriaBeneficiarioViewSet)
router.register(r'beneficiarios', BeneficiarioViewSet)

urlpatterns = [path('', include(router.urls))]