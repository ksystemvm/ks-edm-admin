from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from apps.companies.models import Company


User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    """Serializer para lectura y gestión general de datos del usuario."""
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 
            'username', 
            'email', 
            'first_name', 
            'last_name',
            'phone', 
            'role', 
            'role_display', 
            'is_active'
        ]


class UserRegisterSerializer(serializers.ModelSerializer):
    """Serializer específico para el registro de nuevos usuarios con contraseña."""
    email = serializers.EmailField(
        required=True,
        validators=[
            UniqueValidator(
                queryset=User.objects.all(),
                message="Ya existe una cuenta registrada con este correo electrónico."
            ),
        ],
    )
    password = serializers.CharField(
        write_only=True, 
        required=True,
        style={"input_type": "password"},
        validators=[
            validate_password,
        ]
    )
    password_confirm = serializers.CharField(
        write_only=True, 
        required=True, 
        style={"input_type": "password"}
    )

    class Meta:
        model = User
        fields = [
            'id', 
            'username', 
            'email', 
            'password', 
            'password_confirm',
            'first_name', 
            'last_name', 
            'phone', 
            'role', 
        ]
        extra_kwargs = {
            "first_name": {"required": False},
            "last_name": {"required": False},
        }

    def validate(self, attrs):
        """Valida que ambas contraseñas coincidan."""
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Las contraseñas no coinciden."}
            )
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)

    def get_tokens(self, user):
        """Genera tokens de SimpleJWT para el usuario creado."""
        refresh = RefreshToken.for_user(user)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Serializer personalizado de JWT que añade datos de usuario al payload del token
    y a la respuesta del login.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Campos personalizados agregados al payload desencriptable del JWT
        token['username'] = user.username
        token['email'] = user.email
        token['role'] = user.role

        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        if self.user.is_superuser:
            # active_companies = Company.objects.filter(is_active=True)
            companies = Company.objects.all()
            companies_data = [
                {
                    'id': comp.id,
                    'name': comp.name,
                    'tax_id': comp.tax_id,
                    'is_active': comp.is_active,
                    'role': 'ADMIN',
                    'role_display': 'Administrador',
                    # 'users': comp.users.select_related(),
                }
                for comp in companies
            ]
        else:
            # Para usuarios regulares, solo las empresas donde tienen membresía activa
            memberships = (
                self.user.company_memberships.filter(
                    is_active=True,
                    company__is_active=True
                ).select_related('company')
            )
            companies_data = [
                {
                    'id': m.company.id,
                    'name': m.company.name,
                    'tax_id': m.company.tax_id,
                    'role': m.role,
                    'role_display': m.get_role_display(),
                }
                for m in memberships
            ]

        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'is_superuser': self.user.is_superuser,
        }
        data['companies'] = companies_data

        return data
