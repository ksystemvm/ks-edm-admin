from decimal import Decimal, ROUND_HALF_UP
from django.core.exceptions import PermissionDenied
from django.db import models
from django.db.models import Sum
from django.utils import timezone
from apps.core.models import TimeStampedModel


class PeriodoCargo(TimeStampedModel):
    class Estados(models.TextChoices):
        PENDIENTE = 'PENDIENTE', 'Pendiente'
        ABONADO = 'ABONADO', 'Abonado'
        SOLVENTE = 'SOLVENTE', 'Solvente'
        ANULADO = 'ANULADO', 'Anulado'

    contrato = models.ForeignKey('contratos.Contrato', on_delete=models.PROTECT, related_name='periodos')
    contrato_concepto = models.ForeignKey(
        'contratos.ContratoConcepto', on_delete=models.PROTECT, related_name='periodos'
    )
    periodo = models.DateField(db_index=True, help_text="Primer día del mes facturado (YYYY-MM-01)")

    moneda = models.ForeignKey('core.Moneda', on_delete=models.PROTECT)
    monto_original = models.DecimalField(max_digits=14, decimal_places=2)
    monto_mora = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    monto_pagado = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    estado = models.CharField(max_length=15, choices=Estados.choices, default=Estados.PENDIENTE)

    # Auditoría de Prórroga y Exoneración Manual (Exclusivo Rol ADMIN)
    mora_exonerada = models.BooleanField(default=False)
    fecha_limite_prorroga = models.DateField(null=True, blank=True)
    exonerado_por = models.ForeignKey(
        'core.Usuario', null=True, blank=True, on_delete=models.SET_NULL, related_name='moras_exoneradas'
    )
    motivo_exoneracion = models.CharField(max_length=255, blank=True)
    fecha_exoneracion = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-periodo', 'contrato__codigo_contrato']
        verbose_name = 'Período de Cargo'
        verbose_name_plural = 'Períodos de Cargo'
        constraints = [
            models.UniqueConstraint(
                fields=['contrato_concepto', 'periodo'],
                name='unique_periodo_por_concepto'
            )
        ]

    @property
    def total_a_pagar(self) -> Decimal:
        return self.monto_original + self.monto_mora

    @property
    def saldo_pendiente(self) -> Decimal:
        return max(Decimal('0.00'), self.total_a_pagar - self.monto_pagado)

    @property
    def monto_minimo_sin_mora(self) -> Decimal:
        factor = self.contrato.porcentaje_exencion_mora / Decimal('100.00')
        return (self.monto_original * factor).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    def cumple_umbral_en_plazo(self) -> bool:
        """
        Verifica si los pagos válidos con fecha_operacion dentro del plazo estipulado
        (antes del día de corte o hasta la fecha_limite_prorroga) alcanzan al menos el 70%
        del monto original del concepto.
        """
        dia_limite = max(1, self.contrato.dia_corte_mora - 1)
        fecha_corte = self.fecha_limite_prorroga or self.periodo.replace(day=dia_limite)
        pagado_en_plazo = (
            self.aplicaciones_pago.filter(
                movimiento__anulado=False,
                movimiento__fecha_operacion__lte=fecha_corte
            ).aggregate(total=Sum('monto_aplicado'))['total']
            or Decimal('0.00')
        )
        return pagado_en_plazo >= self.monto_minimo_sin_mora

    def recalcular_pagos(self):
        """Suma todas las aplicaciones de pago vigentes y actualiza solvencia y mora."""
        total_aplicado = (
            self.aplicaciones_pago.filter(movimiento__anulado=False)
            .aggregate(total=Sum('monto_aplicado'))['total']
            or Decimal('0.00')
        )
        self.monto_pagado = total_aplicado
        self.actualizar_estado()
        self.save(update_fields=['monto_pagado', 'estado'])
        self.evaluar_y_aplicar_mora()

    def evaluar_y_aplicar_mora(self, fecha_referencia=None):
        """
        Evalúa si corresponde aplicar, mantener o reversar la mora del 5% sobre el monto original.
        """
        hoy = fecha_referencia or timezone.localdate()

        if self.estado in [self.Estados.SOLVENTE, self.Estados.ANULADO] or not self.contrato_concepto.aplica_mora:
            return

        if self.mora_exonerada:
            if self.monto_mora != Decimal('0.00'):
                self.monto_mora = Decimal('0.00')
                self.actualizar_estado()
                self.save(update_fields=['monto_mora', 'estado'])
            return

        # Regla >= 70% pagado dentro del plazo exime de mora (o la reversa si se concilia luego)
        if self.cumple_umbral_en_plazo():
            if self.monto_mora != Decimal('0.00'):
                self.monto_mora = Decimal('0.00')
                self.actualizar_estado()
                self.save(update_fields=['monto_mora', 'estado'])
            return

        # Si existe una prórroga vigente otorgada por un ADMIN
        if self.fecha_limite_prorroga and hoy <= self.fecha_limite_prorroga:
            return

        fecha_inicio_mora = self.periodo.replace(day=self.contrato.dia_corte_mora)
        if hoy >= fecha_inicio_mora and self.monto_mora == Decimal('0.00'):
            porcentaje = self.contrato.porcentaje_mora / Decimal('100.00')
            self.monto_mora = (self.monto_original * porcentaje).quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )
            self.actualizar_estado()
            self.save(update_fields=['monto_mora', 'estado'])

    def aplicar_exoneracion(self, usuario, motivo: str, fecha_prorroga=None):
        """Permite a un Administrador exonerar definitivamente la mora o conceder prórroga."""
        if not usuario.is_admin:
            raise PermissionDenied("Solo los administradores pueden exonerar moras o extender plazos.")

        self.exonerado_por = usuario
        self.motivo_exoneracion = motivo
        self.fecha_exoneracion = timezone.now()

        if fecha_prorroga:
            self.fecha_limite_prorroga = fecha_prorroga
            self.monto_mora = Decimal('0.00')
            self.mora_exonerada = False
        else:
            self.mora_exonerada = True
            self.monto_mora = Decimal('0.00')

        self.actualizar_estado()
        self.save()

    def actualizar_estado(self):
        if self.estado == self.Estados.ANULADO:
            return
        if self.monto_pagado >= self.total_a_pagar:
            self.estado = self.Estados.SOLVENTE
        elif self.monto_pagado > Decimal('0.00'):
            self.estado = self.Estados.ABONADO
        else:
            self.estado = self.Estados.PENDIENTE

    def __str__(self):
        return f"{self.contrato.codigo_contrato} | {self.periodo.strftime('%Y-%m')} | {self.contrato_concepto.tipo_concepto.nombre} ({self.estado})"


class Movimiento(TimeStampedModel):
    class TiposMovimiento(models.TextChoices):
        CARGO = 'CARGO', 'Cargo Adicional a Cliente'
        ENTRADA_PAGO = 'ENTRADA_PAGO', 'Entrada (Pago de Inquilino)'
        SALIDA_GASTO = 'SALIDA_GASTO', 'Salida (Gasto / Pago a Beneficiario)'

    class MetodosPago(models.TextChoices):
        TRANSFERENCIA = 'TRANSFERENCIA', 'Transferencia Bancaria'
        PAGO_MOVIL = 'PAGO_MOVIL', 'Pago Móvil'
        ZELLE = 'ZELLE', 'Zelle'
        EFECTIVO_USD = 'EFECTIVO_USD', 'Efectivo Divisas'
        EFECTIVO_VES = 'EFECTIVO_VES', 'Efectivo Bolívares'
        USDT = 'USDT', 'Cripto / USDT'
        OTRO = 'OTRO', 'Otro'

    tipo_movimiento = models.CharField(max_length=15, choices=TiposMovimiento.choices)
    fecha_operacion = models.DateField(db_index=True)

    cliente = models.ForeignKey(
        'terceros.Cliente', null=True, blank=True, on_delete=models.PROTECT, related_name='movimientos'
    )
    beneficiario = models.ForeignKey(
        'terceros.Beneficiario', null=True, blank=True, on_delete=models.PROTECT, related_name='movimientos'
    )

    moneda = models.ForeignKey('core.Moneda', on_delete=models.PROTECT)
    monto = models.DecimalField(max_digits=14, decimal_places=2)
    tasa_cambio = models.ForeignKey(
        'core.TasaCambio', null=True, blank=True, on_delete=models.SET_NULL
    )
    valor_tasa_aplicada = models.DecimalField(
        max_digits=18, decimal_places=6, default=Decimal('1.000000'),
        help_text="Valor numérico congelado de la tasa al momento de registrar la operación."
    )
    monto_equivalente_base = models.DecimalField(
        max_digits=14, decimal_places=2,
        help_text="Equivalente convertido a la moneda base del sistema (ej. USD)."
    )

    metodo_pago = models.CharField(max_length=20, choices=MetodosPago.choices, default=MetodosPago.TRANSFERENCIA)
    referencia = models.CharField(max_length=100, blank=True)
    observaciones = models.TextField(blank=True)
    registrado_por = models.ForeignKey(
        'core.Usuario', on_delete=models.PROTECT, related_name='movimientos_registrados'
    )
    anulado = models.BooleanField(default=False)

    class Meta:
        ordering = ['-fecha_operacion', '-created_at']

    def __str__(self):
        return f"{self.get_tipo_movimiento_display()} | {self.monto} {self.moneda.codigo} ({self.fecha_operacion})"


class DetallePagoPeriodo(TimeStampedModel):
    movimiento = models.ForeignKey(
        Movimiento, on_delete=models.CASCADE, related_name='detalles_pago'
    )
    periodo_cargo = models.ForeignKey(
        PeriodoCargo, on_delete=models.PROTECT, related_name='aplicaciones_pago'
    )
    monto_aplicado = models.DecimalField(
        max_digits=14, decimal_places=2,
        help_text="Monto acreditado al período en la moneda del PeriodoCargo."
    )
    tasa_conversion_aplicada = models.DecimalField(
        max_digits=18, decimal_places=6, default=Decimal('1.000000'),
        help_text="Tasa aplicada si la moneda del pago difiere de la moneda del cargo."
    )

    class Meta:
        verbose_name = 'Detalle de Pago por Período'
        verbose_name_plural = 'Detalles de Pago por Período'

    def __str__(self):
        return f"Mov #{self.movimiento_id} -> {self.periodo_cargo} ({self.monto_aplicado})"