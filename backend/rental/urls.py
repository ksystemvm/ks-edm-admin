from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import RentalViewSet, OperationsViewSet, CategoryOperationsViewSet, RentalDetailViewSet

router = DefaultRouter()

router.register(r'contracts', RentalViewSet)
router.register(r'operations', OperationsViewSet)
router.register(r'categories', CategoryOperationsViewSet)
router.register(r'details', RentalDetailViewSet) 

urlpatterns = [
    path('', include(router.urls)),
]