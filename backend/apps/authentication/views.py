from rest_framework import viewsets, permissions, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from apps.authentication.models import User
from apps.authentication.permissions import IsAdminRole
from apps.authentication.serializers import UserRegisterSerializer, CustomTokenObtainPairSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Vista de Login que genera los tokens JWT (Access y Refresh) con datos extendidos del usuario.
    """
    serializer_class = CustomTokenObtainPairSerializer


class UserViewSet(viewsets.ModelViewSet):
    """ViewSet para la administración general de usuarios de la plataforma."""
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    # def get_serializer_class(self):
    #     if self.action == 'create':
    #         return UserRegisterSerializer
    #     return UserSerializer

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        """Endpoint para obtener los datos del usuario actualmente autenticado (/api/v1/users/me/)."""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)


class UserRegisterView(generics.CreateAPIView):
    serializer_class = UserRegisterSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Guarda la instancia del usuario llamando al método create() del serializer
        user = serializer.save()

        # Genera los tokens de SimpleJWT
        tokens = serializer.get_tokens(user)

        response_data = {
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
            "tokens": tokens,
            "message": "Usuario registrado exitosamente.",
        }

        return Response(response_data, status=status.HTTP_201_CREATED)
