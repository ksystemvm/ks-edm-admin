from rest_framework import viewsets
from apps.authentication.permissions import IsSameCompanyObject


class CompanyScopedViewSet(viewsets.ModelViewSet):
    """
    ViewSet Base que filtra automáticamente las consultas (QuerySet) 
    para retornar solo los datos pertenecientes a la empresa del usuario autenticado.
    """
    permission_classes = [IsSameCompanyObject]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if user.is_superuser:
            return qs

        if not user.company:
            return qs.none()

        # Filtrado dinámico según la estructura del modelo
        model = self.queryset.model
        if hasattr(model, 'company'):
            return qs.filter(company=user.company)
        elif hasattr(model, 'floor'):
            return qs.filter(floor__building__company=user.company)
        elif hasattr(model, 'invoice'):
            return qs.filter(invoice__company=user.company)
            
        return qs