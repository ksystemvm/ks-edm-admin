from rest_framework import viewsets
from apps.core.permissions import IsOperadorOrAdminOrReadOnly
from apps.core.mixins import CSVImportExportMixin
from apps.terceros.models import Contacto, Cliente, CategoriaBeneficiario, Beneficiario
from apps.terceros.serializers import (
    ContactoSerializer, ClienteSerializer, CategoriaBeneficiarioSerializer, BeneficiarioSerializer
)
from apps.terceros.resources import ContactoResource, ClienteResource, BeneficiarioResource


class ContactoViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Contacto.objects.all()
    serializer_class = ContactoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = ContactoResource
    search_fields = ['numero_documento', 'nombres', 'apellidos', 'email', 'telefono']
    filterset_fields = ['tipo_documento', 'activo']


class ClienteViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Cliente.objects.select_related('contacto_principal').all()
    serializer_class = ClienteSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = ClienteResource
    search_fields = ['rif_cedula', 'razon_social', 'contacto_principal__nombres', 'contacto_principal__apellidos']
    filterset_fields = ['tipo_persona', 'activo']


class CategoriaBeneficiarioViewSet(viewsets.ModelViewSet):
    queryset = CategoriaBeneficiario.objects.all()
    serializer_class = CategoriaBeneficiarioSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    search_fields = ['nombre']


class BeneficiarioViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Beneficiario.objects.select_related('categoria', 'contacto').all()
    serializer_class = BeneficiarioSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = BeneficiarioResource
    search_fields = ['rif_cedula', 'nombre_razon_social']
    filterset_fields = ['categoria', 'activo']