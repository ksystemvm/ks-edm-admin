from rest_framework import viewsets
from rest_framework.generics import CreateAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.authentication.models import User

from apps.authentication.serializers import (
    CustomTokenObtainPairSerializer,
    CustomerRegistrationSerializer,
    UserSerializer,
)


class CustomTokenObtainPairView(TokenObtainPairView):
    """Punto de entrada para el inicio de sesión con JWT personalizado."""

    serializer_class = CustomTokenObtainPairSerializer


class UserRegisterView(CreateAPIView):
    """Resgitra nuevos usuarios."""

    queryset = User.objects.all()
    serializer_class = CustomerRegistrationSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]


class UserProfileView(viewsets.ModelViewSet):
    """Devuelve el perfil de un usuario."""

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get_object(self):
        return self.request.user

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    """Devuelve la información del usuario autenticado."""

    serializer = UserSerializer(request.user)
    return Response(serializer.data)