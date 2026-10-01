# from rest_framework import viewsets
# from rest_framework.permissions import IsAuthenticated
# from apps.companies.models import Company
# from apps.companies.serializers import CompanySerializer
# from apps.authentication.permissions import IsAdminUserRole


# class CompanyViewSet(viewsets.ModelViewSet):
#     """
#     ViewSet para la gestión multi-empresa.
#     """
#     serializer_class = CompanySerializer
#     permission_classes = [IsAuthenticated, IsAdminUserRole]

#     def get_queryset(self):
#         user = self.request.user
#         if user.company_group:
#             return Company.objects.filter(group=user.company_group)
#         return Company.objects.none()

#     def perform_create(self, serializer):
#         company_group = self.request.user.company_group
#         serializer.save(group=company_group)