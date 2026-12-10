from rest_framework import viewsets
from apps.core.permissions import IsOperadorOrAdminOrReadOnly
from apps.core.mixins import CSVImportExportMixin
from apps.inmuebles.models import Edificio, Piso, TipoPropiedad, Propiedad
from apps.inmuebles.serializers import (
    EdificioSerializer, PisoSerializer, TipoPropiedadSerializer, PropiedadSerializer
)
from apps.inmuebles.resources import PisoResource, PropiedadResource


class EdificioViewSet(viewsets.ModelViewSet):
    queryset = Edificio.objects.select_related('representante_legal').all()
    serializer_class = EdificioSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    search_fields = ['nombre', 'rif']


class PisoViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Piso.objects.select_related('edificio').all()
    serializer_class = PisoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = PisoResource
    filterset_fields = ['edificio']


class TipoPropiedadViewSet(viewsets.ModelViewSet):
    queryset = TipoPropiedad.objects.all()
    serializer_class = TipoPropiedadSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]


class PropiedadViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = Propiedad.objects.select_related('edificio', 'piso', 'tipo').all()
    serializer_class = PropiedadSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = PropiedadResource
    search_fields = ['codigo_identificador', 'observaciones']
    filterset_fields = ['edificio', 'piso', 'tipo', 'estado']