from django.contrib.auth import get_user_model
from rest_framework import serializers
from apps.companies.models import Company, CompanyMember, Currency, ExchangeRate

User = get_user_model()

class CompanySerializer(serializers.ModelSerializer):
    """Serializer para el modelo Company (Empresas)."""
    class Meta:
        model = Company
        fields = [
            'id', 
            'name', 
            'tax_id', 
            'address', 
            'phone', 
            'email', 
            'logo', 
            'sign',
            'is_active', 
            'created_at'
        ]
        read_only_fields = ['created_at']
        

class CompanyMemberDetailSerializer(serializers.ModelSerializer):
    """Información de los usuarios miembros de una empresa."""
    user_id = serializers.ReadOnlyField(source='user.id')
    username = serializers.ReadOnlyField(source='user.username')
    email = serializers.ReadOnlyField(source='user.email')
    fullname = serializers.ReadOnlyField(source='user.fullname')
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = CompanyMember
        fields = [
            'id',
            'user_id',
            'username',
            'email',
            'fullname',
            'role',
            'role_display',
            'is_active',
            'created_at',
        ]


class CompanyDetailSerializer(serializers.ModelSerializer):
    """Serializador completo para listado, creación y edición de empresas."""
    members_count = serializers.IntegerField(read_only=True)
    memberships = CompanyMemberDetailSerializer(many=True, read_only=True)

    class Meta:
        model = Company
        fields = [
            'id',
            'name',
            'tax_id',
            'email',
            'phone',
            'address',
            'logo',
            'sign',
            'is_active',
            'members_count',
            'memberships',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'members_count']        


class CompanyMemberSerializer(serializers.ModelSerializer):
    """Serializer para consultar, asignar y actualizar miembros en una empresa."""
    user_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(is_active=True),
        source='user',
        write_only=True
    )
    user_fullname = serializers.ReadOnlyField(source='user.fullname')
    user_email = serializers.ReadOnlyField(source='user.email')
    user_username = serializers.ReadOnlyField(source='user.username')
    role_display = serializers.CharField(source='get_role_display', read_only=True)

    class Meta:
        model = CompanyMember
        fields = [
            'id',
            'user_id',
            'user_username',
            'user_fullname',
            'user_email',
            'role',
            'role_display',
            'is_active',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_user_id(self, user):
        # Toma la empresa del contexto explícito o de la solicitud
        company = self.context.get('company') or getattr(self.context.get('request'), 'company', None)
        if not company:
            return user

        qs = CompanyMember.objects.filter(company=company, user=user)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        if qs.exists():
            raise serializers.ValidationError("Este usuario ya es miembro de la empresa seleccionada.")
        return user


class CurrencySerializer(serializers.ModelSerializer):
    """Serializer para el modelo Currency (Monedas)."""
    class Meta:
        model = Currency
        fields = [
            'id', 
            'code', 
            'name', 
            'symbol', 
            'is_base', 
            'is_active'
        ]


class ExchangeRateSerializer(serializers.ModelSerializer):
    """Serializer para el modelo ExchangeRate (Tasas de Cambio)."""
    from_currency_code = serializers.ReadOnlyField(source='from_currency.code')
    to_currency_code = serializers.ReadOnlyField(source='to_currency.code')

    class Meta:
        model = ExchangeRate
        fields = [
            'id', 
            'company', 
            'from_currency', 
            'from_currency_code',
            'to_currency', 
            'to_currency_code', 
            'rate', 
            'date'
        ]

    def validate(self, attrs):
        """Validación para evitar registrar tasa de cambio entre la misma moneda."""
        from_curr = attrs.get('from_currency') or getattr(self.instance, 'from_currency', None)
        to_curr = attrs.get('to_currency') or getattr(self.instance, 'to_currency', None)
        if from_curr and to_curr and from_curr == to_curr:
            raise serializers.ValidationError(
                {"currency_error": "La moneda de origen y la moneda de destino no pueden ser iguales."}
            )
        return attrs



