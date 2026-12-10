from decimal import Decimal
from django.db import models
from apps.core.models import TimeStampedModel


class Contrato(TimeStampedModel):
    class Estados(models.TextChoices):
        BORRADOR = 'BORRADOR', 'Borrador'
        ACTIVO = 'ACTIVO', 'Activo'
        VENCIDO = 'VENCIDO', 'Vencido'
        RESCINDIDO = 'RESCINDIDO', 'Rescindido'

    codigo_contrato = models.CharField(max_length=40, unique=True)
    cliente = models.ForeignKey('terceros.Cliente', on_delete=models.PROTECT, related_name='contratos')
    propiedad = models.ForeignKey('inmuebles.Propiedad', on_delete=models.PROTECT, related_name='contratos')
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    estado = models.CharField(max_length=15, choices=Estados.choices, default=Estados.BORRADOR)

    # Reglas de penalización parametrizables por contrato
    porcentaje_mora = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('5.00'),
        help_text="Porcentaje de mora aplicado sobre el monto original del concepto."
    )
    dia_corte_mora = models.PositiveSmallIntegerField(
        default=6,
        help_text="Día del mes a partir del cual se evalúa y aplica la mora (días 1 al 5 sin recargo)."
    )
    porcentaje_exencion_mora = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('70.00'),
        help_text="Porcentaje mínimo pagado antes del día de corte para eximir de mora."
    )
    observaciones = models.TextField(blank=True)

    class Meta:
        ordering = ['-fecha_inicio', 'codigo_contrato']

    def __str__(self):
        return f"{self.codigo_contrato} - {self.cliente.razon_social} ({self.propiedad.codigo_identificador})"


class TipoConcepto(TimeStampedModel):
    nombre = models.CharField(max_length=100, unique=True)
    es_predefinido = models.BooleanField(default=False)
    aplica_mora_por_defecto = models.BooleanField(default=True)
    descripcion = models.TextField(blank=True)

    class Meta:
        ordering = ['-es_predefinido', 'nombre']
        verbose_name = 'Tipo de Concepto'
        verbose_name_plural = 'Tipos de Concepto'

    def __str__(self):
        return self.nombre


class ContratoConcepto(TimeStampedModel):
    contrato = models.ForeignKey(Contrato, on_delete=models.CASCADE, related_name='conceptos')
    tipo_concepto = models.ForeignKey(
        TipoConcepto, on_delete=models.PROTECT, related_name='contrato_conceptos'
    )
    moneda = models.ForeignKey('core.Moneda', on_delete=models.PROTECT)
    monto = models.DecimalField(max_digits=14, decimal_places=2)
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    aplica_mora = models.BooleanField(default=True)
    activo = models.BooleanField(default=True)

    class Meta:
        ordering = ['contrato', 'fecha_inicio', 'tipo_concepto__nombre']
        verbose_name = 'Concepto de Contrato'
        verbose_name_plural = 'Conceptos de Contrato'

    def __str__(self):
        return f"{self.contrato.codigo_contrato} | {self.tipo_concepto.nombre} ({self.monto} {self.moneda.codigo})"