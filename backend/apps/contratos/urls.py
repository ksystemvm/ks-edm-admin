from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.contratos.views import TipoConceptoViewSet, ContratoViewSet, ContratoConceptoViewSet

router = DefaultRouter()
router.register(r'tipos-concepto', TipoConceptoViewSet)
router.register(r'contratos', ContratoViewSet)
router.register(r'contrato-conceptos', ContratoConceptoViewSet)

urlpatterns = [path('', include(router.urls))]