from django.db import models
from apps.core.models import TimeStampedModel


class Contacto(TimeStampedModel):
    class TiposDocumento(models.TextChoices):
        VENEZOLANO = 'V', 'V - Cédula Venezolana'
        EXTRANJERO = 'E', 'E - Cédula Extranjera'
        PASAPORTE = 'P', 'P - Pasaporte'

    tipo_documento = models.CharField(max_length=2, choices=TiposDocumento.choices, default=TiposDocumento.VENEZOLANO)
    numero_documento = models.CharField(max_length=20)
    nombres = models.CharField(max_length=100)
    apellidos = models.CharField(max_length=100)
    telefono = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    direccion = models.TextField(blank=True)
    activo = models.BooleanField(default=True)

    class Meta:
        ordering = ['apellidos', 'nombres']
        constraints = [
            models.UniqueConstraint(
                fields=['tipo_documento', 'numero_documento'],
                name='unique_contacto_documento'
            )
        ]

    @property
    def documento_completo(self) -> str:
        return f"{self.tipo_documento}-{self.numero_documento}"

    @property
    def nombre_completo(self) -> str:
        return f"{self.nombres} {self.apellidos}".strip()

    def __str__(self):
        return f"{self.nombre_completo} ({self.documento_completo})"


class Cliente(TimeStampedModel):
    class TiposPersona(models.TextChoices):
        NATURAL = 'NATURAL', 'Persona Natural'
        JURIDICA = 'JURIDICA', 'Persona Jurídica'

    tipo_persona = models.CharField(max_length=10, choices=TiposPersona.choices, default=TiposPersona.JURIDICA)
    rif_cedula = models.CharField(max_length=20, unique=True, help_text="Ej: J-12345678-9 o V-12345678")
    razon_social = models.CharField(max_length=150)
    contacto_principal = models.ForeignKey(
        Contacto, on_delete=models.PROTECT, related_name='clientes_representados'
    )
    telefono_empresa = models.CharField(max_length=30, blank=True)
    email_facturacion = models.EmailField(blank=True)
    direccion_fiscal = models.TextField(blank=True)
    activo = models.BooleanField(default=True)

    class Meta:
        ordering = ['razon_social']

    def __str__(self):
        return f"{self.razon_social} ({self.rif_cedula})"


class CategoriaBeneficiario(TimeStampedModel):
    nombre = models.CharField(
        max_length=100, unique=True,
        help_text="Ej: Proveedores de Insumos, Servicios, Administración Tributaria, Propietarios"
    )
    descripcion = models.TextField(blank=True)

    class Meta:
        ordering = ['nombre']
        verbose_name = 'Categoría de Beneficiario'
        verbose_name_plural = 'Categorías de Beneficiarios'

    def __str__(self):
        return self.nombre


class Beneficiario(TimeStampedModel):
    categoria = models.ForeignKey(
        CategoriaBeneficiario, on_delete=models.PROTECT, related_name='beneficiarios'
    )
    rif_cedula = models.CharField(max_length=20, unique=True)
    nombre_razon_social = models.CharField(max_length=150)
    contacto = models.ForeignKey(
        Contacto, null=True, blank=True, on_delete=models.SET_NULL, related_name='beneficiarios_asociados'
    )
    datos_bancarios = models.TextField(
        blank=True,
        help_text="Cuentas bancarias, Pago Móvil, Zelle o Wallet USDT."
    )
    activo = models.BooleanField(default=True)

    class Meta:
        ordering = ['nombre_razon_social']

    def __str__(self):
        return f"{self.nombre_razon_social} [{self.categoria.nombre}]"