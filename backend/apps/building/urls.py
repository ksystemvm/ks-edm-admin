from rest_framework.routers import DefaultRouter
from apps.building.views import (
    BuildingViewSet, 
    FloorViewSet, 
    PropertyViewSet, 
    PriceViewSet
)

router = DefaultRouter()
router.register(r'buildings', BuildingViewSet, basename='building')
router.register(r'floors', FloorViewSet, basename='floor')
router.register(r'properties', PropertyViewSet, basename='property')
router.register(r'prices', PriceViewSet, basename='price')

urlpatterns = router.urls