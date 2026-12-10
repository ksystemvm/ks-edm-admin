from django.conf import settings
from django.db import models
from config.models import CompanyScopedModel
from apps.companies.models import Company, Currency
from apps.register.models import Person

class PropertyType(models.TextChoices):
    LOCAL = 'LOCAL', 'Local'
    OFFICE = 'OFFICE', 'Oficina'
    STAND = 'STAND', 'Stand'
    WAREHOUSE = 'WAREHOUSE', 'Depósito / Galpón'
    KIOSK = 'KIOSK', 'Kiosco / Isla'
    
class PropertyStatus(models.TextChoices):
    AVAILABLE = 'AVAILABLE', 'Disponible'
    OCCUPIED = 'OCCUPIED', 'Ocupado'
    RENTED = 'RENTED', 'Alquilado'
    UNAVAILABLE = 'UNAVAILABLE', 'No Operativo'
    MAINTENANCE = 'MAINTENANCE', 'En Mantenimiento'
    RESERVED = 'RESERVED', 'Reservado'

class PriceType(models.TextChoices):
    RENT = 'RENT', "Arrendamiento"
    MAINTENANCE = 'MAINTENANCE', 'Servicios'
    SECURITY = 'SECURITY', 'Vigilancia'
    LATE_FEE = 'LATE_PAYMENT', 'Mora'
    SECURITY_DEPOSIT = 'DEPOSIT', 'Deposito'
    NEW_ENTRY = 'NEW_ENTRY', 'Nuevo Ingreso'
    OTHER = 'OTHER', 'Otros'

class FloorType(models.TextChoices):
    FLOOR = 'FLOOR', "Piso"
    MEZANINE = 'MEZANINE', "Mezanína"
    LOW_LEVEL = 'LOW_LEVEL', "Planta Baja"
    


class Building(CompanyScopedModel):
    """
    Representa un Edificio, Centro Comercial o Complejo Inmobiliario.
    """
    owner = models.ForeignKey(
        Person,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="buildings",
        verbose_name="Propietario"
    )
    name = models.CharField(max_length=100, verbose_name="Nombre del Edificio")
    code = models.CharField(max_length=20, verbose_name="Código de Identificación",)
    address = models.TextField(verbose_name="Dirección")
    total_floors = models.PositiveIntegerField(default=1, verbose_name="Número Total de Pisos/Niveles")
    description = models.TextField(blank=True, null=True, verbose_name="Descripción / Observaciones")

    class Meta:
        db_table = "buildings"
        verbose_name = "Edificio"
        verbose_name_plural = "Edificios"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'code'],
                name='unique_building_code_per_company'
            )
        ]

    def __str__(self):
        return f"{self.name}"


class Floor(CompanyScopedModel):
    """
    Representa los niveles o pisos dentro de un edificio.
    """
    building = models.ForeignKey(
        Building, 
        on_delete=models.CASCADE, 
        related_name="floors",
        verbose_name="Edificio"
    )
    type = models.CharField(
        max_length=30, 
        choices=FloorType.choices, 
        default=FloorType.FLOOR, 
        verbose_name="Tipo de Nivel"
    )
    number = models.IntegerField(verbose_name="Número", help_text="Ej. Piso: 3 / Planta Baja: 0 / Mezanina: 1")
    code = models.CharField(max_length=10, verbose_name="Identificador", help_text="Ej. P1 / PB / MZ1")
    order = models.IntegerField(verbose_name="Posición del Nivel", help_text="Ej. Orden de visualización (menor a mayor)")

    class Meta:
        db_table = "floors"
        verbose_name = "Nivel / Piso"
        verbose_name_plural = "Niveles y Pisos"
        ordering = ['building', 'order']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'building', 'type', 'number'],
                name='unique_floor_type_and_number_in_building_per_company'
            ),
            models.UniqueConstraint(
                fields=['company', 'building', 'code'],
                name='unique_floor_code_in_building_per_company'
            )
        ]

    def __str__(self):
        if self.type in [FloorType.FLOOR, FloorType.MEZANINE]:
            return f"{self.building.name} - {self.get_type_display()} {self.number}"
        return f"{self.building.name} - {self.get_type_display()}"


class Property(CompanyScopedModel):
    """
    Unidad inmobiliaria individual disponible para alquiler o asignación.
    """ 
    floor = models.ForeignKey(
        Floor, 
        on_delete=models.CASCADE, 
        related_name='properties', 
        verbose_name="Piso / Nivel"
    )
    type = models.CharField(
        max_length=20, 
        choices=PropertyType.choices, 
        default=PropertyType.OFFICE, 
        verbose_name="Tipo de Propiedad"
    )
    code = models.CharField(
        max_length=20, 
        verbose_name="Código de Unidad", 
        help_text="Ej. LOC-01, OF-12, GAL-03"
    )
    number = models.IntegerField(verbose_name="Número")
    name = models.CharField(
        max_length=100, 
        null=True, 
        blank=True, 
        verbose_name="Nombre / Identificador Adicional", 
        help_text="Ej. Farmacia Central, Local Esquina"
    )
    area_sqm = models.DecimalField(max_digits=8, decimal_places=2, default=0.00, verbose_name="Área en Metros Cuadrados (m²)")
    status = models.CharField(max_length=30, choices=PropertyStatus.choices, default=PropertyStatus.AVAILABLE)
    bathroom = models.BooleanField(default=False, verbose_name="¿Posee baño interno?")
    description = models.TextField(blank=True, null=True, verbose_name="Detalles del Inmueble")

    class Meta:
        db_table = 'properties'
        verbose_name = "Propiedad / Local"
        verbose_name_plural = "Propiedades y Locales"
        ordering = ['floor', 'type', 'number']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'floor', 'type', 'number'],
                name='unique_property_type_and_number_in_floor_per_company'
            ),
            models.UniqueConstraint(
                fields=['company', 'floor', 'code'],
                name='unique_property_code_in_floor_per_company'
            )
        ]

    @property
    def is_occupied(self):
        return self.status in [PropertyStatus.OCCUPIED, PropertyStatus.RENTED]
    
    @property
    def label(self):
        extra_name = f" - {self.name}" if self.name else ""
        return f"{self.code}{extra_name} ({self.floor.building.name} - {self.floor.code})"
    
    def __str__(self):
        return self.label


class Price(CompanyScopedModel):
    """
    Tarifa o concepto de cobro individual asignado a una propiedad.
    Permite multimoneda por concepto (ej. Canon en USD, Vigilancia en EUR).
    """
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="prices",
        verbose_name="Propiedad"
    )
    concept = models.CharField(
        max_length=30,
        choices=PriceType.choices,
        default=PriceType.RENT,
        verbose_name="Concepto de Cobro"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name="property_prices",
        verbose_name="Moneda"
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Monto",
        default=0.00
    )
    is_percentage = models.BooleanField(
        default=False,
        verbose_name="¿Es Porcentaje?",
        help_text="Útil para conceptos como Mora o comisiones sobre el canon base."
    )
    description = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        verbose_name="Descripción / Observaciones"
    )

    class Meta:
        db_table = "prices"
        verbose_name = "Precio / Tarifa"
        verbose_name_plural = "Precios y Tarifas"
        ordering = ['property', 'concept']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'property', 'concept'],
                name='unique_property_concept_price_per_company'
            )
        ]

    def __str__(self):
        unit = "%" if self.is_percentage else self.currency.code
        return f"{self.property.code} - {self.get_concept_display()}: {self.amount} {unit}"


class PriceHistory(CompanyScopedModel):
    """
    Registro histórico de cambios en las tarifas y cánones de una propiedad.
    Permite auditar modificaciones y consultar qué precio aplicaba en cualquier fecha.
    """
    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="price_history",
        verbose_name="Propiedad"
    )
    concept = models.CharField(
        max_length=30,
        choices=PriceType.choices,
        verbose_name="Concepto"
    )
    currency = models.ForeignKey(
        Currency,
        on_delete=models.PROTECT,
        related_name="historical_prices",
        verbose_name="Moneda"
    )
    old_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name="Monto Anterior"
    )
    new_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        verbose_name="Nuevo Monto"
    )
    valid_from = models.DateField(
        verbose_name="Fecha de Inicio de Vigencia"
    )
    valid_until = models.DateField(
        null=True,
        blank=True,
        verbose_name="Fecha de Fin de Vigencia",
        help_text="Nulo si es el precio vigente actual"
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="price_changes_registered",
        verbose_name="Modificado por"
    )
    change_reason = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name="Motivo del Ajuste",
        help_text="Ej. Ajuste inflacionario anual, Renegociación de contrato, Descuento comercial"
    )

    class Meta:
        db_table = "price_history"
        verbose_name = "Historial de Precio"
        verbose_name_plural = "Historial de Precios"
        ordering = ['-valid_from', '-created_at']
        indexes = [
            models.Index(fields=['company', 'property', 'concept', 'valid_from']),
        ]

    def __str__(self):
        return f"{self.property.code} - {self.get_concept_display()}: {self.new_amount} {self.currency.code} (Desde {self.valid_from})"