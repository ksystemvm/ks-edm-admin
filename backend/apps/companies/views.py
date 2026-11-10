from django.db.models import Count
from rest_framework import viewsets, permissions, exceptions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from core.mixins import CompanyScopedViewSetMixin

from apps.authentication.models import UserRole
from apps.companies.models import Company, Currency, ExchangeRate, CompanyMember
from apps.companies.permissions import IsCompanyAdmin, CanManageCompanies
from apps.companies.serializers import (
    CompanySerializer, 
    CurrencySerializer, 
    ExchangeRateSerializer,
    CompanyMemberSerializer,
    CompanyDetailSerializer,
    CompanyMemberDetailSerializer,
)


class CompanyViewSet(viewsets.ModelViewSet):
    """
    CRUD de empresas y gestión de miembros.
    - Superusuarios y administradores globales: Ven empresas activas e inactivas y todos sus miembros.
    - Usuarios regulares: Ven solo las empresas activas donde mantienen membresía activa.
    """
    serializer_class = CompanyDetailSerializer
    permission_classes = [permissions.IsAuthenticated, CanManageCompanies]

    def get_queryset(self):
        user = self.request.user
        base_qs = Company.objects.annotate(members_count=Count('memberships'))

        # Superusuario o Administrador global visualizan todo el directorio
        if user.is_superuser or getattr(user, 'role', None) == UserRole.ADMIN:
            return base_qs.prefetch_related('memberships__user').order_by('-created_at')

        # Usuarios regulares: solo empresas donde tienen membresía activa y la empresa está activa
        return base_qs.filter(
            memberships__user=user,
            memberships__is_active=True,
            is_active=True
        ).prefetch_related('memberships__user').distinct().order_by('name')

    @action(detail=True, methods=['patch'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        """Activa o desactiva una empresa."""
        company = self.get_object()
        company.is_active = not company.is_active
        company.save(update_fields=['is_active'])
        return Response(
            {
                'detail': f"Empresa '{company.name}' {'activada' if company.is_active else 'desactivada'} correctamente.",
                'is_active': company.is_active
            }, 
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['get', 'post'], url_path='members')
    def members(self, request, pk=None):
        """Lista miembros o vincula un nuevo miembro a la empresa seleccionada."""
        company = self.get_object()

        if request.method == 'GET':
            members = company.memberships.select_related('user').order_by('role', 'user__first_name')
            serializer = CompanyMemberSerializer(members, many=True)
            return Response(serializer.data)

        # POST: Asignar miembro a la empresa
        serializer = CompanyMemberSerializer(
            data=request.data, 
            context={'request': request, 'company': company}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(company=company)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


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
    permission_classes = [permissions.IsAuthenticated]


class ExchangeRateViewSet(CompanyScopedViewSetMixin, viewsets.ModelViewSet):
    """Gestiona las tasas de cambio de la empresa activa indicada en x-company-id."""
    queryset = ExchangeRate.objects.select_related('from_currency', 'to_currency')
    serializer_class = ExchangeRateSerializer
    permission_classes = [permissions.IsAuthenticated]



