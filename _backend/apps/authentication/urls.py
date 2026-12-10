from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.authentication.views import CustomTokenObtainPairView, UserRegisterView, UserViewSet

router = DefaultRouter()

router.register(r'users', UserViewSet, basename='users')

urlpatterns = [
    path('login/', CustomTokenObtainPairView.as_view(), name="token_obtain_pair_custom"),
    path('register/', UserRegisterView.as_view(), name="user_register"),
    path('', include(router.urls)),
]