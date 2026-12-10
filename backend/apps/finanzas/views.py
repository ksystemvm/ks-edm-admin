from decimal import Decimal
from django.db import transaction
from django.db.models import Sum, Count, Q, F
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied

from apps.core.models import Moneda, TasaCambio
from apps.core.permissions import IsAdminRole, IsOperadorOrAdminOrReadOnly
from apps.inmuebles.models import Propiedad
from apps.contratos.models import Contrato
from apps.finanzas.models import PeriodoCargo, Movimiento
from apps.finanzas.serializers import (
    PeriodoCargoSerializer, ExonerarMoraSerializer, GenerarCargosSerializer, MovimientoSerializer
)
from apps.finanzas.services import (
    generar_cargos_y_auditar, auditar_inquilinos_y_cargos, primer_dia_mes
)


class PeriodoCargoViewSet(viewsets.ModelViewSet):
    queryset = PeriodoCargo.objects.select_related(
        'contrato__cliente', 'contrato__propiedad',
        'contrato_concepto__tipo_concepto', 'moneda', 'exonerado_por'
    ).all()
    serializer_class = PeriodoCargoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    search_fields = ['contrato__codigo_contrato', 'contrato__cliente__razon_social', 'contrato__propiedad__codigo_identificador']
    filterset_fields = ['contrato', 'contrato__cliente', 'periodo', 'estado', 'moneda', 'mora_exonerada']

    @action(
        detail=True,
        methods=['post'],
        url_path='exonerar-mora',
        permission_classes=[IsAdminRole],
    )
    def exonerar_mora(self, request, pk=None):
        """
        Exclusivo ADMIN: Exonera la mora del 5% de forma definitiva u otorga
        una prórroga con nueva fecha límite de corte.
        """
        periodo = self.get_object()
        serializer = ExonerarMoraSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        periodo.aplicar_exoneracion(
            usuario=request.user,
            motivo=serializer.validated_data['motivo'],
            fecha_prorroga=serializer.validated_data.get('fecha_limite_prorroga'),
        )
        return Response({
            'mensaje': 'Prórroga/exoneración registrada correctamente.',
            'periodo': PeriodoCargoSerializer(periodo).data,
        })

    @action(
        detail=False,
        methods=['post'],
        url_path='generar-cargos',
        permission_classes=[IsOperadorOrAdminOrReadOnly],
    )
    def generar_cargos(self, request):
        """Ejecuta manualmente la generación de cargos mensuales y la auditoría."""
        serializer = GenerarCargosSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resultado = generar_cargos_y_auditar(
            fecha_hasta=serializer.validated_data.get('fecha_hasta')
        )
        return Response(resultado, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='auditoria')
    def auditoria(self, request):
        """Comprueba integridad entre propiedades alquiladas, contratos activos y cargos del mes."""
        return Response(auditar_inquilinos_y_cargos())


class MovimientoViewSet(viewsets.ModelViewSet):
    queryset = Movimiento.objects.select_related(
        'cliente', 'beneficiario', 'moneda', 'tasa_cambio', 'registrado_por'
    ).prefetch_related('detalles_pago__periodo_cargo__contrato_concepto__tipo_concepto').all()
    serializer_class = MovimientoSerializer
    permission_classes = [IsOperadorOrAdminOrReadOnly]
    search_fields = ['referencia', 'observaciones', 'cliente__razon_social', 'beneficiario__nombre_razon_social']
    filterset_fields = ['tipo_movimiento', 'cliente', 'beneficiario', 'moneda', 'metodo_pago', 'anulado']

    def get_queryset(self):
        qs = super().get_queryset()
        # Los usuarios comunes (OPERADOR / LECTURA) nunca ven movimientos de Salida (Gastos)
        if not self.request.user.es_admin:
            qs = qs.exclude(tipo_movimiento=Movimiento.TiposMovimiento.SALIDA_GASTO)
        return qs

    def perform_create(self, serializer):
        tipo = serializer.validated_data.get('tipo_movimiento')
        if tipo == Movimiento.TiposMovimiento.SALIDA_GASTO and not self.request.user.es_admin:
            raise PermissionDenied("Solo los administradores pueden registrar movimientos de Salida (Gastos).")
        serializer.save()    

    @action(
        detail=True,
        methods=['post'],
        url_path='anular',
        permission_classes=[IsAdminRole],
    )
    @transaction.atomic
    def anular(self, request, pk=None):
        """Exclusivo ADMIN: Anula un movimiento y recalcula la solvencia/mora de los períodos vinculados."""
        movimiento = self.get_object()
        if movimiento.anulado:
            return Response({'detail': 'Este movimiento ya se encuentra anulado.'}, status=status.HTTP_400_BAD_REQUEST)

        movimiento.anulado = True
        movimiento.save(update_fields=['anulado'])

        for detalle in movimiento.detalles_pago.select_related('periodo_cargo'):
            detalle.periodo_cargo.recalcular_pagos()

        return Response({'mensaje': 'Movimiento anulado y saldos recalculados correctamente.'})


class DashboardFinancieroView(APIView):
    """
    Endpoint consolidado para el Dashboard principal en Angular:
    - Tasas vigentes (BCV USD, BCV EUR, Binance USDT)
    - Ocupación del edificio
    - Resumen de cobranza y morosidad por moneda
    - Flujo de caja del mes (Ingresos vs Egresos en moneda base USD)
    - Auditoría de integridad de inquilinos
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hoy = timezone.localdate()
        mes_actual = primer_dia_mes(hoy)

        # 1. Últimas tasas registradas por moneda origen
        tasas_vigentes = {}
        for codigo in ['USD', 'EUR', 'USDT']:
            ultima = TasaCambio.objects.filter(
                moneda_origen__codigo=codigo, moneda_destino__codigo='VES'
            ).first()
            if ultima:
                tasas_vigentes[codigo] = {
                    'tasa': ultima.tasa,
                    'fuente': ultima.fuente,
                    'fecha_vigencia': ultima.fecha_vigencia,
                }

        # 2. Ocupación de propiedades
        total_propiedades = Propiedad.objects.exclude(estado=Propiedad.Estados.INACTIVO).count()
        alquiladas = Propiedad.objects.filter(estado=Propiedad.Estados.ALQUILADO).count()
        disponibles = Propiedad.objects.filter(estado=Propiedad.Estados.DISPONIBLE).count()
        mantenimiento = Propiedad.objects.filter(estado=Propiedad.Estados.MANTENIMIENTO).count()
        porcentaje_ocupacion = round((alquiladas / total_propiedades * 100), 2) if total_propiedades else 0

        # 3. Cartera por moneda (Períodos activos no anulados)
        periodos_activos = PeriodoCargo.objects.exclude(estado=PeriodoCargo.Estados.ANULADO)
        resumen_cartera = (
            periodos_activos
            .values('moneda__codigo', 'moneda__simbolo')
            .annotate(
                total_facturado=Sum('monto_original'),
                total_mora=Sum('monto_mora'),
                total_cobrado=Sum('monto_pagado'),
            )
            .order_by('moneda__codigo')
        )

        # 4. Flujo de caja del mes en curso (equivalente moneda base USD)
        es_admin = request.user.es_admin
        movs_mes = Movimiento.objects.filter(
            anulado=False,
            fecha_operacion__year=hoy.year,
            fecha_operacion__month=hoy.month,
        )
        ingresos_mes_usd = (
            movs_mes.filter(tipo_movimiento=Movimiento.TiposMovimiento.ENTRADA_PAGO)
            .aggregate(total=Sum('monto_equivalente_base'))['total'] or Decimal('0.00')
        )
        egresos_mes_usd = (
            movs_mes.filter(tipo_movimiento=Movimiento.TiposMovimiento.SALIDA_GASTO)
            .aggregate(total=Sum('monto_equivalente_base'))['total'] or Decimal('0.00')
        )

        # 5. Conteo de solvencia del mes actual
        periodos_mes = periodos_activos.filter(periodo=mes_actual)
        conteo_estados_mes = {
            item['estado']: item['cantidad']
            for item in periodos_mes.values('estado').annotate(cantidad=Count('id'))
        }

        # 6. Top 5 contratos con saldo pendiente o mora
        morosos = (
            periodos_activos
            .filter(estado__in=[PeriodoCargo.Estados.PENDIENTE, PeriodoCargo.Estados.ABONADO])
            .values(
                'contrato__id',
                'contrato__codigo_contrato',
                'contrato__cliente__razon_social',
                'contrato__propiedad__codigo_identificador',
                'moneda__codigo',
            )
            .annotate(
                deuda_total=Sum(F('monto_original') + F('monto_mora') - F('monto_pagado')),
                mora_acumulada=Sum('monto_mora'),
            )
            .order_by('-deuda_total')[:5]
        )

        return Response({
            'fecha_corte': hoy.isoformat(),
            'mes_actual': mes_actual.isoformat(),
            'tasas_vigentes': tasas_vigentes,
            'ocupacion': {
                'total': total_propiedades,
                'alquiladas': alquiladas,
                'disponibles': disponibles,
                'mantenimiento': mantenimiento,
                'porcentaje_ocupacion': porcentaje_ocupacion,
            },
            'flujo_caja_mes_usd': {
                'ingresos': ingresos_mes_usd,
                'egresos': egresos_mes_usd,
                'balance_neto': (ingresos_mes_usd - egresos_mes_usd) if es_admin else None,
            },
            'resumen_cartera_por_moneda': list(resumen_cartera),
            'estados_cargos_mes_actual': conteo_estados_mes,
            'top_cuentas_por_cobrar': list(morosos),
            'auditoria_integridad': auditar_inquilinos_y_cargos(mes_actual),
        })