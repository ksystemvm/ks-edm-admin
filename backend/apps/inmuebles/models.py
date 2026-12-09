from decimal import Decimal
from django.db import models
from apps.core.models import TimeStampedModel


class Edificio(TimeStampedModel):
    nombre = models.CharField(max_length=150)
    rif = models.CharField(max_length=20, unique=True)
    direccion = models.TextField()
    representante_legal = models.ForeignKey(
        'terceros.Contacto', on_delete=models.PROTECT, related_name='edificios_representados'
    )
    cantidad_pisos = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['nombre']

    def __str__(self):
        return f"{self.nombre} ({self.rif})"


class Piso(TimeStampedModel):
    edificio = models.ForeignKey(Edificio, on_delete=models.CASCADE, related_name='pisos')
    numero_nivel = models.CharField(max_length=30, help_text="Ej: PB, Mezanina, Piso 1")
    orden = models.SmallIntegerField(default=0)
    descripcion = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ['edificio', 'orden', 'numero_nivel']
        constraints = [
            models.UniqueConstraint(fields=['edificio', 'numero_nivel'], name='unique_piso_edificio')
        ]

    def __str__(self):
        return f"{self.edificio.nombre} - {self.numero_nivel}"


class TipoPropiedad(TimeStampedModel):
    nombre = models.CharField(
        max_length=80, unique=True,
        help_text="Ej: Local Comercial, Stand/Kiosko, Oficina"
    )
    descripcion = models.TextField(blank=True)

    class Meta:
        ordering = ['nombre']
        verbose_name = 'Tipo de Propiedad'
        verbose_name_plural = 'Tipos de Propiedad'

    def __str__(self):
        return self.nombre


class Propiedad(TimeStampedModel):
    class Estados(models.TextChoices):
        DISPONIBLE = 'DISPONIBLE', 'Disponible'
        ALQUILADO = 'ALQUILADO', 'Alquilado'
        MANTENIMIENTO = 'MANTENIMIENTO', 'En Mantenimiento'
        INACTIVO = 'INACTIVO', 'Inactivo'

    edificio = models.ForeignKey(Edificio, on_delete=models.PROTECT, related_name='propiedades')
    piso = models.ForeignKey(Piso, on_delete=models.PROTECT, related_name='propiedades')
    tipo = models.ForeignKey(TipoPropiedad, on_delete=models.PROTECT, related_name='propiedades')
    codigo_identificador = models.CharField(max_length=30, help_text="Ej: L-101, K-04, OF-202")
    area_m2 = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    estado = models.CharField(max_length=15, choices=Estados.choices, default=Estados.DISPONIBLE)
    observaciones = models.TextField(blank=True)

    class Meta:
        ordering = ['edificio', 'piso__orden', 'codigo_identificador']
        verbose_name = 'Propiedad'
        verbose_name_plural = 'Propiedades'
        constraints = [
            models.UniqueConstraint(
                fields=['edificio', 'codigo_identificador'],
                name='unique_propiedad_edificio'
            )
        ]

    def __str__(self):
        return f"{self.codigo_identificador} ({self.tipo.nombre} - {self.piso.numero_nivel})"