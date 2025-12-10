from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import PersonViewSet

router = DefaultRouter()

router.register(r'person', PersonViewSet, basename='person')

urlpatterns = [
    path('/', include(router.urls)),
]