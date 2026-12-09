from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, permissions, exceptions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from config.mixins import CompanyScopedViewSetMixin
from config.permissions import IsCompanyAdmin, IsCompanySupervisorOrAdmin

from apps.authentication.models import UserRole
from apps.authentication.permissions import IsPlatformSuperAdmin
from apps.companies.models import Company, Currency, ExchangeRate, CompanyMember, CompanySettings
from apps.companies.permissions import IsCompanyAdmin
from apps.companies.permissions import IsTargetCompanyAdmin
from apps.companies.serializers import (
    CompanySerializer, 
    CurrencySerializer, 
    ExchangeRateSerializer,
    CompanyMemberSerializer,
    CompanySettingsSerializer,
)


class CompanyViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    CRUD de empresas y gestión de miembros.
    - Superusuarios y administradores globales: Ven empresas activas e inactivas y todos sus miembros.
    - Usuarios regulares: Ven solo las empresas activas donde mantienen membresía activa.
    """
    serializer_class = CompanySerializer
    def get_queryset(self):
        """
        - Superusuarios ven todas las empresas del SaaS.
        - Usuarios estándar solo ven empresas donde tienen membresía activa.
        """
        user = self.request.user
        if not user or not user.is_authenticated:
            return Company.objects.none()

        if user.is_superuser or getattr(user, 'role', None) == UserRole.ADMIN:
            return Company.objects.all().order_by('name')

        return Company.objects.filter(
            memberships__user=user,
            memberships__is_active=True
        ).distinct().order_by('name')

    def get_permissions(self):
        """Asigna permisos dinámicos según la acción ejecutada."""
        # Creación y eliminación de empresas a nivel plataforma
        if self.action in ['create', 'destroy']:
            return [IsPlatformSuperAdmin()]

        # Modificación de datos de la empresa o gestión de miembros
        if self.action in ['update', 'partial_update', 'members', 'manage_member']:
            return [permissions.IsAuthenticated(), IsTargetCompanyAdmin()]

        # Listar y ver detalles (filtrado previamente por get_queryset)
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=['get', 'post'], url_path='members')
    def members(self, request, pk=None):
        """
        GET  /api/companies/{id}/members/  -> Lista los miembros de la empresa.
        POST /api/companies/{id}/members/  -> Agrega un nuevo miembro a la empresa.
        """
        company = self.get_object()

        if request.method == 'GET':
            members = company.memberships.select_related('user').all().order_by('-is_active', 'user__first_name')
            serializer = CompanyMemberSerializer(members, many=True, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        # POST: Asignación de nuevo colaborador
        serializer = CompanyMemberSerializer(
            data=request.data,
            context={'request': request, 'company': company}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(company=company)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch', 'delete'], url_path=r'members/(?P<member_id>[^/.]+)')
    def manage_member(self, request, pk=None, member_id=None):
        """
        PATCH  /api/companies/{id}/members/{member_id}/ -> Cambia el rol o activa/desactiva.
        DELETE /api/companies/{id}/members/{member_id}/ -> Revoca el acceso (desactivación lógica).
        """
        company = self.get_object()
        membership = get_object_or_404(CompanyMember, id=member_id, company=company)

        # Evitar que el administrador se revoque o desactive a sí mismo por error
        if membership.user == request.user and request.method == 'DELETE':
            return Response(
                {"detail": "No puedes revocar tu propia membresía de administrador."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if request.method == 'DELETE':
            membership.is_active = False
            membership.save(update_fields=['is_active', 'updated_at'])
            return Response(
                {"detail": f"Acceso revocado exitosamente para {membership.user.username}."},
                status=status.HTTP_200_OK
            )

        # PATCH: Actualización de rol o estado
        serializer = CompanyMemberSerializer(
            instance=membership,
            data=request.data,
            partial=True,
            context={'request': request, 'company': company}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class CompanyMemberViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """
    CRUD para gestionar los colaboradores y roles de la empresa activa.
    Requiere rol ADMIN en la empresa y cabecera 'x-company-id'.
    """
    queryset = CompanyMember.objects.select_related('user').order_by('role', 'user__first_name')
    serializer_class = CompanyMemberSerializer
    permission_classes = [permissions.IsAuthenticated, IsCompanyAdmin]

    def destroy(self, request, *args, **kwargs):
        """Evita que un administrador se elimine a sí mismo si es el único de la empresa."""
        member = self.get_object()
        if member.user == request.user:
            return Response(
                {"detail": "No puedes revocar tu propia membresía de administrador."},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class CurrencyViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """Gestiona las monedas de la empresa activa indicada en x-company-id."""
    queryset = Currency.objects.all()
    serializer_class = CurrencySerializer
    permission_classes = [permissions.IsAuthenticated, IsCompanyAdmin]


class ExchangeRateViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """Gestiona las tasas de cambio de la empresa activa indicada en x-company-id."""
    queryset = ExchangeRate.objects.select_related('from_currency', 'to_currency')
    serializer_class = ExchangeRateSerializer
    permission_classes = [permissions.IsAuthenticated]


class CompanySettingsViewSet(CompanyScopedViewSetMixin, viewsets.GenericViewSet):
    """
    Consulta y edición del panel de parámetros generales de la empresa activa.
    - GET   /api/companies/settings/current/
    - PATCH /api/companies/settings/current/
    """
    queryset = CompanySettings.objects.select_related('company', 'default_currency').all()
    serializer_class = CompanySettingsSerializer
    permission_classes = [IsCompanyAdmin]

    @action(detail=False, methods=['get', 'patch', 'put'], url_path='current')
    def current(self, request):
        company = self.get_company()
        settings_obj, _ = CompanySettings.objects.get_or_create(company=company)

        if request.method in ['PATCH', 'PUT']:
            serializer = self.get_serializer(
                settings_obj,
                data=request.data,
                partial=(request.method == 'PATCH'),
            )
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)

        serializer = self.get_serializer(settings_obj)
        return Response(serializer.data)



