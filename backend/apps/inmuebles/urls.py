from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.inmuebles.views import EdificioViewSet, PisoViewSet, TipoPropiedadViewSet, PropiedadViewSet

router = DefaultRouter()
router.register(r'edificios', EdificioViewSet)
router.register(r'pisos', PisoViewSet)
router.register(r'tipos-propiedad', TipoPropiedadViewSet)
router.register(r'propiedades', PropiedadViewSet)

urlpatterns = [path('', include(router.urls))]