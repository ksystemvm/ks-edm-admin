from django.contrib.auth import get_user_model
from rest_framework import serializers
from config.mixins import CompanyScopedSerializerMixin
from apps.authentication.models import User
from apps.authentication.serializers import UserSerializer
from apps.companies.models import Company, CompanyMember, Currency, ExchangeRate, CompanySettings

User = get_user_model()

class CompanySerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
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
        

class CompanyMemberDetailSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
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


class CompanyDetailSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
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


class CompanyMemberSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    """Serializer para consultar, asignar y actualizar miembros en una empresa."""
    user_detail = UserSerializer(source='user', read_only=True)
    user_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(is_active=True),
        source='user',
        write_only=True
    )
    is_active = serializers.BooleanField(default=True)
    
    class Meta:
        model = CompanyMember
        fields = [
            'id',
            'company',
            'user',
            'user_id',
            'user_detail',
            'role',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'company', 'user', 'created_at', 'updated_at']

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


class CurrencySerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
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


class ExchangeRateSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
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


class CompanySettingsSerializer(CompanyScopedSerializerMixin, serializers.ModelSerializer):
    policy_display = serializers.CharField(
        source='get_contract_expiration_policy_display', read_only=True
    )
    default_currency_code = serializers.CharField(
        source='default_currency.code', read_only=True
    )

    class Meta:
        model = CompanySettings
        fields = [
            'id',
            'contract_expiration_policy',
            'policy_display',
            'default_contract_duration_months',
            'auto_expire_contracts',
            'grace_days',
            'default_late_fee_percentage',
            'auto_apply_late_fees',
            'default_currency',
            'default_currency_code',
            'contract_prefix',
            'payment_order_prefix',
            'invoice_prefix',
            'expense_prefix',
            'expense_payment_prefix',
            'maintenance_order_prefix',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']



