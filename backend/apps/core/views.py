from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.core.models import Usuario, Moneda, TasaCambio
from apps.core.serializers import UsuarioSerializer, MonedaSerializer, TasaCambioSerializer
from apps.core.permissions import IsAdminRole, IsOperadorOrAdminOrReadOnly
from apps.core.mixins import CSVImportExportMixin
from apps.core.resources import TasaCambioResource
from apps.core.services import sincronizar_tasas_automaticas, ScraperTasasError


class PerfilActualView(APIView):
    """Devuelve los datos y permisos del usuario autenticado para inicializar Angular."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UsuarioSerializer(request.user).data)


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all().order_by('username')
    serializer_class = UsuarioSerializer
    permission_classes = [IsAdminRole]
    search_fields = ['username', 'first_name', 'last_name', 'email']
    filterset_fields = ['role', 'is_active']


class MonedaViewSet(viewsets.ModelViewSet):
    queryset = Moneda.objects.all()
    serializer_class = MonedaSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    filterset_fields = ['activa', 'es_moneda_base']


class TasaCambioViewSet(CSVImportExportMixin, viewsets.ModelViewSet):
    queryset = TasaCambio.objects.select_related('moneda_origen', 'moneda_destino', 'registrado_por').all()
    serializer_class = TasaCambioSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    resource_class = TasaCambioResource
    filterset_fields = ['moneda_origen', 'moneda_destino', 'fuente']
    ordering_fields = ['fecha_vigencia', 'tasa']

    def perform_create(self, serializer):
        serializer.save(registrado_por=self.request.user)

    @action(detail=False, methods=['post'], url_path='sincronizar-automaticas')
    def sincronizar_automaticas(self, request):
        """Dispara desde Angular la captura en tiempo real de BCV (USD/EUR) y Binance P2P (USDT)."""
        try:
            tasas = sincronizar_tasas_automaticas(usuario=request.user)
            return Response({
                'mensaje': 'Tasas BCV y Binance P2P actualizadas correctamente.',
                'tasas': TasaCambioSerializer(tasas, many=True).data,
            }, status=status.HTTP_201_CREATED)
        except ScraperTasasError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_502_BAD_GATEWAY)