from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import CountryViewSet, PersonViewSet

router = DefaultRouter()

router.register(r'person', PersonViewSet, basename='person')
router.register(r'country', CountryViewSet, basename='country')

urlpatterns = [
    path('', include(router.urls)),
]