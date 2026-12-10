from rest_framework import viewsets
from apps.core.permissions import IsOperadorOrAdminOrReadOnly
from apps.core.mixins import CSVImportExportMixin
from apps.contratos.models import TipoConcepto, Contrato, ContratoConcepto
from apps.contratos.serializers import (
    TipoConceptoSerializer, ContratoSerializer, ContratoConceptoSerializer
)
from apps.contratos.resources import ContratoResource, ContratoConceptoResource


class TipoConceptoViewSet(viewsets.ModelViewSet):
    queryset = TipoConcepto.objects.all()
    serializer_class = TipoConceptoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    search_fields = ['nombre']


class ContratoViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Contrato.objects.select_related('cliente', 'propiedad').prefetch_related('conceptos').all()
    serializer_class = ContratoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = ContratoResource
    search_fields = ['codigo_contrato', 'cliente__razon_social', 'cliente__rif_cedula', 'propiedad__codigo_identificador']
    filterset_fields = ['estado', 'cliente', 'propiedad']


class ContratoConceptoViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = ContratoConcepto.objects.select_related('contrato', 'tipo_concepto', 'moneda').all()
    serializer_class = ContratoConceptoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = ContratoConceptoResource
    filterset_fields = ['contrato', 'tipo_concepto', 'moneda', 'activo']