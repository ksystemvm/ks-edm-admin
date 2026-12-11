from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction
from rest_framework import serializers
from apps.core.models import Moneda
from apps.finanzas.models import PeriodoCargo, Movimiento, DetallePagoPeriodo
from apps.finanzas.services import registrar_pago_inquilino, obtener_tasa_vigente


class PeriodoCargoSerializer(serializers.ModelSerializer):
    contrato_codigo = serializers.CharField(source='contrato.codigo_contrato', read_only=True)
    cliente_id = serializers.IntegerField(source='contrato.cliente.id', read_only=True)
    cliente_razon_social = serializers.CharField(source='contrato.cliente.razon_social', read_only=True)
    propiedad_codigo = serializers.CharField(source='contrato.propiedad.codigo_identificador', read_only=True)
    concepto_nombre = serializers.CharField(source='contrato_concepto.tipo_concepto.nombre', read_only=True)
    moneda_codigo = serializers.CharField(source='moneda.codigo', read_only=True)
    moneda_simbolo = serializers.CharField(source='moneda.simbolo', read_only=True)
    total_a_pagar = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    saldo_pendiente = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    monto_minimo_sin_mora = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    exonerado_por_nombre = serializers.CharField(source='exonerado_por.get_full_name', read_only=True, default=None)

    class Meta:
        model = PeriodoCargo
        fields = [
            'id', 'contrato', 'contrato_codigo', 'cliente_id', 'cliente_razon_social',
            'propiedad_codigo', 'contrato_concepto', 'concepto_nombre', 'periodo',
            'moneda', 'moneda_codigo', 'moneda_simbolo',
            'monto_original', 'monto_mora', 'monto_pagado',
            'total_a_pagar', 'saldo_pendiente', 'monto_minimo_sin_mora',
            'estado', 'mora_exonerada', 'fecha_limite_prorroga',
            'exonerado_por', 'exonerado_por_nombre', 'motivo_exoneracion', 'fecha_exoneracion',
        ]


class ExonerarMoraSerializer(serializers.Serializer):
    motivo = serializers.CharField(max_length=255, required=True, allow_blank=False)
    fecha_limite_prorroga = serializers.DateField(
        required=False, allow_null=True,
        help_text="Si se envía, otorga prórroga hasta esta fecha. Si se omite o es null, exonera la mora definitivamente."
    )


class GenerarCargosSerializer(serializers.Serializer):
    fecha_hasta = serializers.DateField(required=False, allow_null=True)


class AplicacionPagoInputSerializer(serializers.Serializer):
    periodo_cargo = serializers.PrimaryKeyRelatedField(queryset=PeriodoCargo.objects.all())
    monto_aplicado = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal('0.01'))
    tasa_conversion = serializers.DecimalField(
        max_digits=18, decimal_places=6, required=False, default=Decimal('1.000000')
    )


class DetallePagoPeriodoSerializer(serializers.ModelSerializer):
    periodo = serializers.DateField(source='periodo_cargo.periodo', read_only=True)
    concepto = serializers.CharField(source='periodo_cargo.contrato_concepto.tipo_concepto.nombre', read_only=True)
    moneda_cargo = serializers.CharField(source='periodo_cargo.moneda.codigo', read_only=True)

    class Meta:
        model = DetallePagoPeriodo
        fields = ['id', 'periodo_cargo', 'periodo', 'concepto', 'moneda_cargo', 'monto_aplicado', 'tasa_conversion_aplicada']


class MovimientoSerializer(serializers.ModelSerializer):
    cliente_nombre = serializers.CharField(source='cliente.razon_social', read_only=True, default=None)
    beneficiario_nombre = serializers.CharField(source='beneficiario.nombre_razon_social', read_only=True, default=None)
    moneda_codigo = serializers.CharField(source='moneda.codigo', read_only=True)
    moneda_simbolo = serializers.CharField(source='moneda.simbolo', read_only=True)
    registrado_por_nombre = serializers.CharField(source='registrado_por.username', read_only=True)
    detalles_pago = DetallePagoPeriodoSerializer(many=True, read_only=True)
    aplicaciones = AplicacionPagoInputSerializer(many=True, write_only=True, required=False)

    class Meta:
        model = Movimiento
        fields = [
            'id', 'tipo_movimiento', 'fecha_operacion',
            'cliente', 'cliente_nombre', 'beneficiario', 'beneficiario_nombre',
            'moneda', 'moneda_codigo', 'moneda_simbolo',
            'monto', 'tasa_cambio', 'valor_tasa_aplicada', 'monto_equivalente_base',
            'metodo_pago', 'referencia', 'observaciones',
            'registrado_por', 'registrado_por_nombre', 'anulado',
            'detalles_pago', 'aplicaciones', 'created_at'
        ]
        read_only_fields = ['monto_equivalente_base', 'registrado_por', 'anulado']

    def validate(self, attrs):
        tipo = attrs.get('tipo_movimiento')
        cliente = attrs.get('cliente')
        beneficiario = attrs.get('beneficiario')
        aplicaciones = attrs.get('aplicaciones', [])

        if tipo == Movimiento.TiposMovimiento.ENTRADA_PAGO:
            if not cliente:
                raise serializers.ValidationError({'cliente': 'Debe indicar el cliente que realiza el pago.'})
            if not aplicaciones:
                raise serializers.ValidationError({'aplicaciones': 'Debe indicar al menos un período a abonar.'})
            for item in aplicaciones:
                periodo = item['periodo_cargo']
                if periodo.contrato.cliente_id != cliente.id:
                    raise serializers.ValidationError(
                        f"El período #{periodo.id} no pertenece al cliente seleccionado."
                    )
                if item['monto_aplicado'] > periodo.saldo_pendiente:
                    raise serializers.ValidationError(
                        f"El monto aplicado ({item['monto_aplicado']}) supera el saldo pendiente ({periodo.saldo_pendiente}) del período {periodo.periodo}."
                    )

        elif tipo == Movimiento.TiposMovimiento.SALIDA_GASTO:
            if not beneficiario:
                raise serializers.ValidationError({'beneficiario': 'Debe indicar el beneficiario del gasto.'})

        elif tipo == Movimiento.TiposMovimiento.CARGO:
            if not cliente:
                raise serializers.ValidationError({'cliente': 'Debe indicar el cliente al cual se le imputa el cargo.'})

        return attrs

    def create(self, validated_data):
        usuario = self.context['request'].user
        aplicaciones = validated_data.pop('aplicaciones', [])
        tipo = validated_data['tipo_movimiento']

        if tipo == Movimiento.TiposMovimiento.ENTRADA_PAGO:
            return registrar_pago_inquilino(
                cliente=validated_data['cliente'],
                moneda=validated_data['moneda'],
                monto=validated_data['monto'],
                fecha_operacion=validated_data['fecha_operacion'],
                metodo_pago=validated_data.get('metodo_pago', Movimiento.MetodosPago.TRANSFERENCIA),
                referencia=validated_data.get('referencia', ''),
                observaciones=validated_data.get('observaciones', ''),
                usuario=usuario,
                aplicaciones=aplicaciones,
                valor_tasa_manual=validated_data.get('valor_tasa_aplicada'),
            )

        # Para SALIDA_GASTO o CARGO adicional
        moneda_base = Moneda.objects.get(es_moneda_base=True)
        moneda = validated_data['moneda']
        tasa_manual = validated_data.get('valor_tasa_aplicada')

        if tasa_manual and tasa_manual != Decimal('1.000000'):
            tasa_obj = validated_data.get('tasa_cambio')
            tasa_valor = tasa_manual
        else:
            tasa_obj, tasa_valor = obtener_tasa_vigente(moneda, moneda_base, fecha=validated_data['fecha_operacion'])

        monto_base = (validated_data['monto'] * tasa_valor).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

        return Movimiento.objects.create(
            **validated_data,
            tasa_cambio=tasa_obj,
            valor_tasa_aplicada=tasa_valor,
            monto_equivalente_base=monto_base,
            registrado_por=usuario,
        )