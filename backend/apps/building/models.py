from django.db import models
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
    LATE_PAYMENT = 'LATE_PAYMENT', 'Mora'
    DEPOSIT = 'DEPOSIT', 'Deposito'
    # NEW_ENTRY = 'NEW_ENTRY', 'Nuevo Ingreso'
    # OTHER = 'OTHER', 'Otros'


class Building(models.Model):
    """
    Modelo que representa un Edificio, Centro Comercial o Complejo de Locales.
    """
    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name="buildings",
        verbose_name="Empresa Administradora"
    )
    owner = models.ForeignKey(
        Person,
        on_delete=models.CASCADE,
        null=True,
        related_name="buildings",
        verbose_name="Propietario"
    )
    name = models.CharField(max_length=100, verbose_name="Nombre del Edificio")
    code = models.CharField(max_length=20, unique=True, verbose_name="Código de Identificación")
    address = models.TextField(verbose_name="Dirección Ubicación")
    total_floors = models.PositiveIntegerField(default=1, verbose_name="Número Total de Pisos/Niveles")
    description = models.TextField(blank=True, null=True, verbose_name="Descripción / Observaciones")
    is_active = models.BooleanField(default=True, verbose_name="¿Está Activo?")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "buildings"
        verbose_name = "Edificio"
        verbose_name_plural = "Edificios"

    def __str__(self):
        return f"{self.name}"


class Floor(models.Model):
    """
    Representa los niveles o pisos dentro de un edificio.
    """
    building = models.ForeignKey(
        Building, 
        on_delete=models.CASCADE, 
        related_name="floors",
        verbose_name="Edificio"
    )
    name = models.CharField(max_length=50, verbose_name="Piso", help_text="Ej. Piso 1 / Planta Baja")
    number = models.IntegerField(verbose_name="Número ó Nivel")

    class Meta:
        db_table = "floors"
        verbose_name = "Piso"
        verbose_name_plural = "Pisos"
        unique_together = ('building', 'number')
        ordering = ['building', 'number']

    def __str__(self):
        return f"{self.building.name} - {self.name}"


class Property(models.Model):
    """
    Unidad individual para alquiler (Local Comercial, Oficina, Depósito, Galpón).
    """ 
    floor = models.ForeignKey(
        Floor, 
        on_delete=models.CASCADE, 
        related_name='properties', 
        verbose_name="Piso / Nivel"
    )
    code = models.CharField(max_length=30, verbose_name="Número de Local (ej. P1 - Oficina 10)")
    property_type = models.CharField(
        max_length=20, 
        choices=PropertyType.choices, 
        default=PropertyType.OFFICE, 
        verbose_name="Tipo de Propiedad"
    )
    area_sqm = models.DecimalField(
        max_digits=8, 
        decimal_places=2, 
        verbose_name="Área en Metros Cuadrados (m²)"
    )
    status = models.CharField(
        max_length=30, 
        choices=PropertyStatus.choices, 
        default=PropertyStatus.AVAILABLE
    )
    description = models.TextField(blank=True, null=True, verbose_name="Detalles del Local")

    class Meta:
        db_table = 'properties'
        verbose_name = "Propiedad / Local"
        verbose_name_plural = "Propiedades y Locales"
        unique_together = ("floor", "code")

    @property
    def is_occupied(self):
        if self.status in ["OCCUPIED", "RENTED"]:
            return True
        return False
    
    @property
    def label(self):
        return f"{self.code} ({self.floor.building.name} - {self.get_property_type_display()})"
    
    def __str__(self):
        return f"{self.label}"


class Price(models.Model):
    """
    Estructura de cánon de arrendamiento, mantenimiento y servicios asignados a una propiedad.
    """
    properties=models.OneToOneField(
        Property, 
        on_delete=models.CASCADE, 
        related_name="price_structure",
        verbose_name="Propiedad"
    )
    currency = models.ForeignKey(
        Currency, 
        on_delete=models.PROTECT, 
        related_name='prices', 
        verbose_name="Moneda de Facturación"
    )
    rent_amount = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        verbose_name="Monto de Canon de Arrendamiento"
    )
    maintenance_fee = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Cuota de Condominio / Mantenimiento"
    )
    surveillance_fee = models.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Cuota de Vigilancia / Seguridad"
    )
    late_fee_percentage = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        default=0.00, 
        verbose_name="Porcentaje de Interés por Mora (%)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Última Actualización de Precios")

    class Meta:
        db_table = "prices"
        verbose_name = "Estructura de Precio"
        verbose_name_plural = "Estructuras de Precios"

    def __str__(self):
        return f"Precios para {self.properties.code} ({self.currency.code})"

    @property
    def total_monthly_fee(self):
        """Calcula el costo total mensual sumando el canon base y gastos operativos."""
        return self.rent_amount + self.maintenance_fee + self.surveillance_fee

    