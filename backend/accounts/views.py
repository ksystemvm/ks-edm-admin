# backend/accounts/views.py

from rest_framework_simplejwt.views import TokenObtainPairView
from .token import MyTokenObtainPairSerializer

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import viewsets, permissions

from .models import User
from .serializers import UserSerializer

class UserDetailView(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    """
    Devuelve la información del usuario autenticado   
    """
    serializer = UserSerializer(request.user)
    return Response(serializer.data)