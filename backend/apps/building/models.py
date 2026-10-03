from django.db import models
from apps.companies.models import Company, Currency
from apps.register.models import Person

class PropertyTypes(models.TextChoices):
    LOCAL = 'LOCAL', 'Local'
    OFFICE = 'OFFICE', 'Oficina'
    STAND = 'STAND', 'Stand'
    
class PropertyStates(models.TextChoices):
    AVAILABLE = 'AVAILABLE', 'Disponible'
    OCCUPIED = 'OCCUPIED', 'Ocupado'
    UNAVAILABLE = 'UNAVAILABLE', 'No Operativo'
    MAINTENANCE = 'MAINTENANCE', 'En Mantenimiento'

class PriceType(models.TextChoices):
    RENT = 'RENT', "Arrendamiento"
    MAINTENANCE = 'MAINTENANCE', 'Servicios'
    SECURITY = 'SECURITY', 'Vigilancia'
    LATE_PAYMENT = 'LATE_PAYMENT', 'Mora'
    DEPOSIT = 'DEPOSIT', 'Deposito'
    # NEW_ENTRY = 'NEW_ENTRY', 'Nuevo Ingreso'
    # OTHER = 'OTHER', 'Otros'



class Building(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, verbose_name="Empresa")
    owner = models.ForeignKey(Person, on_delete=models.PROTECT, verbose_name="Propietario", related_name="buildings", limit_choices_to={'type': 'OWNER'})

    name = models.CharField(max_length=100, verbose_name="Nombre del Edificio")
    tax_id = models.CharField(max_length=20, blank=True, null=True, unique=True, verbose_name="RIF", help_text="Nro de RIF del Edificio")
    address = models.CharField(max_length=200, blank=True, null=True, verbose_name="Dirección")
    currency = models.ForeignKey(Currency, on_delete=models.PROTECT, null=True, verbose_name="Moneda", related_name="buildings")

    is_active = models.BooleanField(default=True, verbose_name="Activo")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Edificio"
        verbose_name_plural = "Edificios"

    def __str__(self):
        return f"{self.name}"


class Floor(models.Model):
    building = models.ForeignKey(Building, on_delete=models.CASCADE, verbose_name="Edificio", related_name="floors")

    name = models.CharField(max_length=20, verbose_name="Piso", help_text="Ej. Piso 1 / Planta Baja")
    code = models.CharField(max_length=5, verbose_name="Código", help_text="P1 / PB")
    number = models.IntegerField(verbose_name="Número")

    class Meta:
        verbose_name = "Piso"
        verbose_name_plural = "Pisos"
        unique_together = ('building', 'number')

    def __str__(self):
        return f"{self.building.name} - {self.name}"


class Property(models.Model):
    building = models.ForeignKey(Building, on_delete=models.CASCADE, verbose_name="Edificio", related_name="properties")
    floor = models.ForeignKey(Floor, on_delete=models.RESTRICT, null=True, verbose_name="Piso", related_name="properties")

    type = models.CharField(max_length=20, choices=PropertyTypes, verbose_name="Tipo de Propiedad", default=PropertyTypes.OFFICE)
    name = models.CharField(max_length=20, verbose_name="Nombre", help_text="Ej. Ofic-01, Local-2")
    number = models.IntegerField(verbose_name="Número")
    status = models.CharField(max_length=30, choices=PropertyStates, default=PropertyStates.AVAILABLE)

    class Meta:
        verbose_name = "Propiedad"
        verbose_name_plural = "Propiedades"
        unique_together = ("type", "number", "floor")

    @property
    def is_occupied(self):
        if self.state == "OCCUPIED":
            return True
        return False
    
    @property
    def label(self):
        return f"{self.get_property_type_display()} {self.number} - {self.floor.code}"

    def __str__(self):
        return f"{self.label}"


class Price(models.Model):
    property = models.ForeignKey(Property, on_delete=models.CASCADE, verbose_name="Propiedad", related_name="prices")
    type = models.CharField(max_length=20, choices=PriceType, default=PriceType.RENT)
    price = models.DecimalField(decimal_places=2, max_digits=20, verbose_name="Precio", default=0.00)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Propiedad"
        verbose_name_plural = "Propiedades"
        unique_together = ('property', 'type')

    def __str__(self):
        return f"{self.property.number} - {self.get_type_display()}: {self.price}"


