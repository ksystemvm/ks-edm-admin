from rest_framework import exceptions
from apps.companies.models import Company, CompanyMember


class CompanyScopedViewSetMixin:
    """
    Mixin para ModelViewSet que aísla las operaciones por la empresa activa
    obtenida vía cabecera 'x-company-id'.
    """

    def perform_authentication(self, request):
        super().perform_authentication(request)
        if not getattr(self, 'swagger_fake_view', False):
            self.resolve_company_context(request)

    def resolve_company_context(self, request):
        if getattr(request, 'company', None):
            return request.company

        company_id = request.headers.get('x-company-id')
        if not company_id:
            raise exceptions.ValidationError(
                {"detail": "Debes especificar la cabecera 'x-company-id'."}
            )

        user = request.user
        if not user or not user.is_authenticated:
            return None

        # Superusuario: acceso a cualquier empresa activa
        if user.is_superuser:
            company = Company.objects.filter(id=company_id, is_active=True).first()
            if not company:
                raise exceptions.ValidationError(
                    {"detail": f"No se encontró una empresa activa con el ID {company_id}."}
                )
            request.company = company
            request.current_role = 'ADMIN'
            return company

        # Usuario estándar: verificación de membresía activa
        membership = (
            CompanyMember.objects.select_related('company')
            .filter(company_id=company_id, user=user, is_active=True, company__is_active=True)
            .first()
        )
        if not membership:
            raise exceptions.PermissionDenied(
                "No tienes acceso a la empresa seleccionada o tu membresía está inactiva."
            )

        request.company = membership.company
        request.company_member = membership
        request.current_role = membership.role
        return membership.company

    def get_company(self):
        company = getattr(self.request, 'company', None)
        if not company and not getattr(self, 'swagger_fake_view', False):
            company = self.resolve_company_context(self.request)
        return company

    def get_queryset(self):
        # Compatibilidad con drf-spectacular / OpenAPI schema generation
        if getattr(self, 'swagger_fake_view', False):
            return super().get_queryset().none()

        queryset = super().get_queryset()
        company = self.get_company()
        if not company:
            return queryset.none()
        return queryset.filter(company=company)

    def perform_create(self, serializer):
        serializer.save(company=self.get_company())


class CompanyScopedSerializerMixin:
    """Filtra automáticamente los QuerySets de claves foráneas hacia la empresa activa."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        company = getattr(request, 'company', None) if request else None

        if company:
            for field in self.fields.values():
                if hasattr(field, 'queryset') and field.queryset is not None:
                    model = getattr(field.queryset, 'model', None)
                    if model and hasattr(model, 'company'):
                        field.queryset = field.queryset.filter(company=company)