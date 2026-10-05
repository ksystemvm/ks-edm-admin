from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from apps.authentication.models import User
from apps.companies.serializers import CompanySerializer


class UserSerializer(serializers.ModelSerializer):
    """Serializer para lectura y gestión general de datos del usuario."""
    company_detail = CompanySerializer(source='company', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'phone', 'role', 'role_display', 'company', 'company_detail', 'is_active'
        ]


class UserRegisterSerializer(serializers.ModelSerializer):
    """Serializer específico para el registro de nuevos usuarios con contraseña."""
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'first_name', 'last_name', 'phone', 'role', 'company']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()
        return user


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
        token['company_id'] = user.company.id if user.company else None

        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        # Información extendida devuelta en la respuesta HTTP al iniciar sesión
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'role': self.user.role,
            'role_display': self.user.get_role_display(),
            'company': {
                'id': self.user.company.id,
                'name': self.user.company.name
            } if self.user.company else None
        }

        return data

    

# from rest_framework import serializers
# from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
# from apps.authentication.models import User, UserRole


# class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
#     """Personaliza el JWT para incluir información de la empresa y el rol del usuario."""

#     @classmethod
#     def get_token(cls, user):
#         token = super().get_token(user)
#         token["username"] = user.username
#         token["role"] = user.role
#         token["company_id"] = user.company.id if user.company else None
#         return token


# class UserSerializer(serializers.ModelSerializer):
#     """Serializador principal para la consulta de información de usuarios."""

#     fullname = serializers.CharField(read_only=True)
#     company_name = serializers.ReadOnlyField(source="company.name")
#     company_currency = serializers.ReadOnlyField(source="company.currency_id")
#     company_tax_id = serializers.ReadOnlyField(source="company.tax_id")
    

#     class Meta:
#         model = User
#         fields = [
#             "id",
#             "username",
#             "email",
#             "first_name",
#             "last_name",
#             "fullname",
#             "role",
#             "phone",
#             "company",
#             "company_name",
#             "company_currency"
#         ]
#         read_only_fields = ["id", "role", "fullname"]


# class CustomerRegistrationSerializer(serializers.ModelSerializer):
#     """Serializador para el registro de usuarios."""

#     password = serializers.CharField(write_only=True, min_length=8)

#     class Meta:
#         model = User
#         fields = [
#             "username", 
#             "email", 
#             "password", 
#             "first_name", 
#             "last_name",
#             "phone",
#             "role",
#         ]

#     def create(self, validated_data):
#         role = validated_data.get("role", None)
#         if role and role in ['ADMINISTRATOR', 'OWNER', 'MANAGER', 'SUPERVISOR', 'SALESPERSON', 'STAFF']:
#             is_staff = True
#         else:
#             is_staff = False

#         user = User.objects.create_user(
#             username=validated_data["username"],
#             email=validated_data["email"],
#             password=validated_data["password"],
#             first_name=validated_data.get("first_name", ""),
#             last_name=validated_data.get("last_name", ""),
#             phone=validated_data.get("phone", ""),
#             role=validated_data.get("role", "USER"),
#             is_staff=is_staff
#         )
#         return user