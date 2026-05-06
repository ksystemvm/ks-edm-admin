from rest_framework.routers import DefaultRouter
from django.urls import path, include
from accounts.views import UserDetailView, MyTokenObtainPairView, me, RegisterUserView

router = DefaultRouter()

router.register(r'profile', UserDetailView, basename='profile')

urlpatterns = [
    path('login/', MyTokenObtainPairView.as_view(), name="token_obtain_pair_custom"),
    path('me/', me, name="me"),
    path('register/', RegisterUserView.as_view(), name="register"),
    path('user/', include(router.urls)),
]