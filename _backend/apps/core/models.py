from django.contrib.auth.models import AbstractUser
from django.db import models


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Usuario(AbstractUser):
    class Roles(models.TextChoices):
        ADMIN = 'ADMIN', 'Administrador'
        OPERADOR = 'OPERADOR', 'Operador Administrativo'
        LECTURA = 'LECTURA', 'Consulta / Auditoría'

    role = models.CharField(max_length=15, choices=Roles.choices, default=Roles.OPERADOR)
    telefono = models.CharField(max_length=25, blank=True)

    @property
    def es_admin(self) -> bool:
        return self.rol == self.Roles.ADMIN or self.is_superuser

    @property
    def puede_editar(self) -> bool:
        return self.rol in [self.Roles.ADMIN, self.Roles.OPERADOR] or self.is_superuser

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_rol_display()})"


class Moneda(TimeStampedModel):
    codigo = models.CharField(max_length=10, unique=True, help_text="Ej: USD, EUR, VES, USDT")
    nombre = models.CharField(max_length=50)
    simbolo = models.CharField(max_length=10)
    es_moneda_base = models.BooleanField(
        default=False,
        help_text="Moneda de referencia para consolidar reportes financieros (ej. USD)."
    )
    activa = models.BooleanField(default=True)

    class Meta:
        ordering = ['-es_moneda_base', 'codigo']
        verbose_name = 'Moneda'
        verbose_name_plural = 'Monedas'

    def save(self, *args, **kwargs):
        if self.es_moneda_base:
            Moneda.objects.filter(es_moneda_base=True).exclude(pk=self.pk).update(es_moneda_base=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.codigo} ({self.simbolo})"


class TasaCambio(TimeStampedModel):
    class Fuentes(models.TextChoices):
        BCV = 'BCV', 'Banco Central de Venezuela (BCV)'
        BINANCE_P2P = 'BINANCE_P2P', 'Binance P2P'
        MANUAL = 'MANUAL', 'Registro Manual'
        CSV = 'CSV', 'Importación CSV'

    moneda_origen = models.ForeignKey(
        Moneda, on_delete=models.PROTECT, related_name='tasas_como_origen'
    )
    moneda_destino = models.ForeignKey(
        Moneda, on_delete=models.PROTECT, related_name='tasas_como_destino'
    )
    tasa = models.DecimalField(max_digits=18, decimal_places=6)
    fuente = models.CharField(max_length=20, choices=Fuentes.choices, default=Fuentes.MANUAL)
    fecha_vigencia = models.DateTimeField(db_index=True)
    registrado_por = models.ForeignKey(
        Usuario, null=True, blank=True, on_delete=models.SET_NULL, related_name='tasas_registradas'
    )

    class Meta:
        ordering = ['-fecha_vigencia']
        verbose_name = 'Tasa de Cambio'
        verbose_name_plural = 'Tasas de Cambio'
        indexes = [
            models.Index(fields=['moneda_origen', 'moneda_destino', '-fecha_vigencia']),
        ]

    def __str__(self):
        return f"1 {self.moneda_origen.codigo} = {self.tasa} {self.moneda_destino.codigo} ({self.fuente})"