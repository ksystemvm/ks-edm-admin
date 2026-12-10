from django.utils.deprecation import MiddlewareMixin
from rest_framework_simplejwt.authentication import JWTAuthentication
from apps.companies.models import Company, CompanyMember


class CompanyContextMiddleware(MiddlewareMixin):
    """
    Puebla el contexto de empresa en 'request.company' para solicitudes tradicionales de Django
    (como el Admin) y como respaldo temprano para APIs.
    """
    def process_request(self, request):
        request.company = None
        request.company_member = None
        request.current_role = None

        company_id = request.headers.get('x-company-id')
        if not company_id:
            return None

        # Autenticación JWT para peticiones de API antes de llegar al ViewSet
        if not getattr(request, 'user', None) or not request.user.is_authenticated:
            try:
                auth_result = JWTAuthentication().authenticate(request)
                if auth_result is not None:
                    request.user, _ = auth_result
            except Exception:
                return None

        if not request.user or not request.user.is_authenticated:
            return None

        if request.user.is_superuser:
            company = Company.objects.filter(id=company_id, is_active=True).first()
            if company:
                request.company = company
                request.current_role = 'ADMIN'
            return None

        membership = (
            CompanyMember.objects.select_related('company')
            .filter(company_id=company_id, user=request.user, is_active=True, company__is_active=True)
            .first()
        )
        if membership:
            request.company = membership.company
            request.company_member = membership
            request.current_role = membership.role

        return None