import calendar
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction
from django.utils import timezone
from apps.core.models import Moneda, TasaCambio
from apps.inmuebles.models import Propiedad
from apps.contratos.models import Contrato, ContratoConcepto
from apps.finanzas.models import PeriodoCargo, Movimiento, DetallePagoPeriodo


def primer_dia_mes(fecha: date) -> date:
    return fecha.replace(day=1)


def ultimo_dia_mes(fecha: date) -> date:
    _, ultimo = calendar.monthrange(fecha.year, fecha.month)
    return fecha.replace(day=ultimo)


def iterar_meses(inicio: date, fin: date):
    actual = primer_dia_mes(inicio)
    limite = primer_dia_mes(fin)
    while actual <= limite:
        yield actual
        if actual.month == 12:
            actual = actual.replace(year=actual.year + 1, month=1)
        else:
            actual = actual.replace(month=actual.month + 1)


@transaction.atomic
def generar_cargos_y_auditar(fecha_hasta: date | None = None) -> dict:
    """
    1. Recorre todos los contratos ACTIVOS y genera los PeriodoCargo faltantes desde su
       fecha_inicio hasta el mes indicado (por defecto el mes en curso), respetando la
       vigencia de cada ContratoConcepto.
    2. Evalúa mora automáticamente si corresponde.
    3. Ejecuta auditoría de integridad entre propiedades ALQUILADAS y contratos ACTIVOS.
    """
    hoy = fecha_hasta or timezone.localdate()
    mes_actual = primer_dia_mes(hoy)
    creados = 0
    existentes = 0

    contratos_activos = Contrato.objects.filter(
        estado=Contrato.Estados.ACTIVO,
        fecha_inicio__lte=ultimo_dia_mes(hoy),
    ).select_related('cliente', 'propiedad')

    for contrato in contratos_activos:
        limite_contrato = min(hoy, contrato.fecha_fin)
        conceptos = ContratoConcepto.objects.filter(
            contrato=contrato,
            activo=True
        ).select_related('moneda', 'tipo_concepto')

        for mes in iterar_meses(contrato.fecha_inicio, limite_contrato):
            fin_mes = ultimo_dia_mes(mes)
            for concepto in conceptos:
                if concepto.fecha_inicio <= fin_mes and concepto.fecha_fin >= mes:
                    periodo_obj, created = PeriodoCargo.objects.get_or_create(
                        contrato_concepto=concepto,
                        periodo=mes,
                        defaults={
                            'contrato': contrato,
                            'moneda': concepto.moneda,
                            'monto_original': concepto.monto,
                            'estado': PeriodoCargo.Estados.PENDIENTE,
                        },
                    )
                    if created:
                        creados += 1
                    else:
                        existentes += 1

                    periodo_obj.evaluar_y_aplicar_mora(fecha_referencia=hoy)

    auditoria = auditar_inquilinos_y_cargos(mes_referencia=mes_actual)

    return {
        'mes_referencia': mes_actual.isoformat(),
        'cargos_creados': creados,
        'cargos_existentes': existentes,
        'auditoria': auditoria,
    }


def auditar_inquilinos_y_cargos(mes_referencia: date | None = None) -> dict:
    """
    Comprueba:
    - Propiedades marcadas como ALQUILADO que no tienen contrato ACTIVO.
    - Contratos ACTIVOS cuya propiedad no está marcada como ALQUILADO.
    - Contratos ACTIVOS vigentes en el mes que no poseen ningún PeriodoCargo generado.
    """
    mes = primer_dia_mes(mes_referencia or timezone.localdate())
    fin_mes = ultimo_dia_mes(mes)

    propiedades_alquiladas = Propiedad.objects.filter(estado=Propiedad.Estados.ALQUILADO)
    propiedades_sin_contrato = [
        {'id': p.id, 'codigo': p.codigo_identificador, 'edificio': p.edificio.nombre}
        for p in propiedades_alquiladas
        if not p.contratos.filter(estado=Contrato.Estados.ACTIVO).exists()
    ]

    contratos_vigentes = Contrato.objects.filter(
        estado=Contrato.Estados.ACTIVO,
        fecha_inicio__lte=fin_mes,
        fecha_fin__gte=mes,
    ).select_related('cliente', 'propiedad')

    contratos_sin_cargo_mes = []
    propiedades_estado_desincronizado = []

    for c in contratos_vigentes:
        if c.propiedad.estado != Propiedad.Estados.ALQUILADO:
            propiedades_estado_desincronizado.append({
                'contrato': c.codigo_contrato,
                'propiedad': c.propiedad.codigo_identificador,
                'estado_actual': c.propiedad.estado,
            })

        tiene_cargos = PeriodoCargo.objects.filter(contrato=c, periodo=mes).exists()
        if not tiene_cargos:
            contratos_sin_cargo_mes.append({
                'contrato_id': c.id,
                'codigo_contrato': c.codigo_contrato,
                'cliente': c.cliente.razon_social,
                'propiedad': c.propiedad.codigo_identificador,
            })

    total_alertas = (
        len(propiedades_sin_contrato)
        + len(contratos_sin_cargo_mes)
        + len(propiedades_estado_desincronizado)
    )

    return {
        'ok': total_alertas == 0,
        'total_alertas': total_alertas,
        'propiedades_alquiladas_sin_contrato': propiedades_sin_contrato,
        'contratos_activos_sin_cargo_en_mes': contratos_sin_cargo_mes,
        'propiedades_estado_desincronizado': propiedades_estado_desincronizado,
    }


def obtener_tasa_vigente(moneda_origen: Moneda, moneda_destino: Moneda, fecha=None) -> tuple[TasaCambio | None, Decimal]:
    """
    Busca la tasa más reciente hasta la fecha indicada entre dos monedas (directa o inversa).
    """
    if moneda_origen.id == moneda_destino.id:
        return None, Decimal('1.000000')

    qs = TasaCambio.objects.all()
    if fecha:
        qs = qs.filter(fecha_vigencia__date__lte=fecha)

    directa = qs.filter(moneda_origen=moneda_origen, moneda_destino=moneda_destino).first()
    if directa:
        return directa, directa.tasa

    inversa = qs.filter(moneda_origen=moneda_destino, moneda_destino=moneda_origen).first()
    if inversa and inversa.tasa > 0:
        valor_inverso = (Decimal('1.000000') / inversa.tasa).quantize(
            Decimal('0.000001'), rounding=ROUND_HALF_UP
        )
        return inversa, valor_inverso

    raise ValueError(f"No existe tasa de cambio registrada entre {moneda_origen.codigo} y {moneda_destino.codigo}.")


@transaction.atomic
def registrar_pago_inquilino(
    *,
    cliente,
    moneda: Moneda,
    monto: Decimal,
    fecha_operacion: date,
    metodo_pago: str,
    referencia: str = '',
    observaciones: str = '',
    usuario,
    aplicaciones: list[dict],
    valor_tasa_manual: Decimal | None = None,
) -> Movimiento:
    """
    Registra un movimiento de ENTRADA_PAGO, congela la tasa de conversión a moneda base
    y distribuye el pago entre uno o varios PeriodoCargo recalculando solvencia y mora.

    Parámetro `aplicaciones`:
    [{'periodo_cargo': PeriodoCargo, 'monto_aplicado': Decimal, 'tasa_conversion': Decimal (opcional)}]
    """
    moneda_base = Moneda.objects.get(es_moneda_base=True)

    if valor_tasa_manual:
        tasa_obj = None
        tasa_a_base = valor_tasa_manual
    else:
        tasa_obj, tasa_a_base = obtener_tasa_vigente(moneda, moneda_base, fecha=fecha_operacion)

    monto_base = (monto * tasa_a_base).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    movimiento = Movimiento.objects.create(
        tipo_movimiento=Movimiento.TiposMovimiento.ENTRADA_PAGO,
        fecha_operacion=fecha_operacion,
        cliente=cliente,
        moneda=moneda,
        monto=monto,
        tasa_cambio=tasa_obj,
        valor_tasa_aplicada=tasa_a_base,
        monto_equivalente_base=monto_base,
        metodo_pago=metodo_pago,
        referencia=referencia,
        observaciones=observaciones,
        registrado_por=usuario,
    )

    for item in aplicaciones:
        periodo: PeriodoCargo = item['periodo_cargo']
        monto_aplicado: Decimal = item['monto_aplicado']
        tasa_conv: Decimal = item.get('tasa_conversion', Decimal('1.000000'))

        DetallePagoPeriodo.objects.create(
            movimiento=movimiento,
            periodo_cargo=periodo,
            monto_aplicado=monto_aplicado,
            tasa_conversion_aplicada=tasa_conv,
        )
        periodo.recalcular_pagos()

    return movimiento