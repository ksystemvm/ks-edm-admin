from django.db import models

# Create your models here.

class Country(models.Model):
    country_name = models.CharField(max_length=40, unique=True, null=False)
    country_code = models.CharField(max_length=6, unique=True, null=False)

    class Meta:
        verbose_name_plural = "Countries"
        unique_together = ('country_name', 'country_code')
        ordering = ['country_name']

    @property
    def country_label(self):
        return f"{self.country_name} ({self.country_code})"

    def __str__(self):
        return self.country_label

class State(models.Model):
    """ Modelo de datos de los Estados / Provincias """
    state_name = models.CharField(max_length=40)
    country = models.ForeignKey(Country, on_delete=models.CASCADE, blank=True, null=True, related_name="states")

    class Meta:
        unique_together = ('state_name', 'country')
        ordering = ['state_name']

    @property
    def state_label(self):
        return f"{self.state_name} ({self.country.country_code})"
    
    @property
    def country_label(self):
        return self.country.country_label
    
    def __str__(self):
        return self.state_label

class Person(models.Model):
    DOCUMENT_TYPES = (
        ('V', 'Venezolano (V)'),
        ('E', 'Extranjero (E)'),
        # ('J', 'Jurídico'),
        ('P', 'Pasaporte (P)'),
        # ('G', 'Gubernamental'),
    )
    PERSON_TYPE_CHOICE = (
        ('OWNER', 'Propietario'),
        ('CUSTOMER', 'Cliente'),
        ('WORKER', 'Trabajador'),
        ('ADMINISTRATOR', 'Administrador'),
        ('PROVIDER', 'Proveedor'),
    )
    type = models.CharField(max_length=20, choices=PERSON_TYPE_CHOICE, default="CUSTOMER")
    doc_type = models.CharField(max_length=2, choices=DOCUMENT_TYPES, default='V')
    personal_id = models.CharField(max_length=20, blank=True, null=True, unique=True, help_text="Cédula, RIF o Pasaporte")
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100, blank=True, null=True)
    email = models.EmailField(unique=True, blank=True, null=True)
    phone = models.CharField(max_length=30, blank=True, null=True)

    is_active = models.BooleanField(default=True)
    
    address = models.TextField(blank=True, null=True)
    country = models.ForeignKey(Country, on_delete=models.RESTRICT, null=True, related_name="persons")
    state = models.ForeignKey(State, on_delete=models.RESTRICT, null=True, related_name="persons")
    city = models.CharField(max_length=60, blank=True, null=True)
    
    birth_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def full_name(self):
        if self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name
    
    @property
    def person_label(self):
        return f"{self.full_name} | {self.doc_type}-{self.personal_id}"

    @property
    def person_doc_id(self):
        return f"{self.doc_type}-{self.personal_id}"

    def __str__(self):
        # return f"{self.personal_id} - {self.first_name} {self.last_name}"
        return self.person_label


class Tenant(models.Model):
    is_active = models.BooleanField(default=True)
    person = models.OneToOneField(Person, on_delete=models.CASCADE, null=True, blank=True, related_name="tenant_profile")
    company_name = models.CharField(max_length=200, blank=True, null=True, help_text="Válido si el arrendatario es persona jurídica")
    company_id = models.CharField(max_length=20, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.company_name if self.company_name else self.person.full_name


class Currency(models.Model):
    POSITION_CHOICE = (
        ('LEFT', 'Izquierda ($100)'),
        ('RIGHT', 'Derecha (100€)'),
    )
    is_active = models.BooleanField(default=True)
    currency_name = models.CharField(max_length=60)
    currency_code = models.CharField(max_length=3, unique=True, null=True, blank=True, help_text="Ej: USD, VES, EUR")
    currency_symbol = models.CharField(max_length=5)
    currency_position = models.CharField(choices=POSITION_CHOICE, default='LEFT')
    is_base = models.BooleanField(default=False, help_text="Marcar solo una como moneda base del sistema")

    class Meta:
        verbose_name_plural = "Currencies"

    def __str__(self):
        return f"{self.currency_name} ({self.currency_code})"

class Exchange(models.Model):
    currency = models.ForeignKey(Currency, on_delete=models.CASCADE, related_name="exchange_rates")
    date = models.DateField()
    rate = models.DecimalField(max_digits=20, decimal_places=8, default=1)

    class Meta:
        unique_together = ('currency', 'date')
        ordering = ['-date']

    def __str__(self):
        return f"{self.currency.currency_code} - {self.date}: {self.rate}"

class Building(models.Model):
    building_name = models.CharField(max_length=100)
    building_rif = models.CharField(max_length=20, blank=True, null=True, unique=True, help_text="Nro de RIF del Edificio")
    building_address = models.CharField(max_length=200)

    owner = models.ForeignKey(Person, on_delete=models.RESTRICT, related_name="buildings", limit_choices_to={'type': 'OWNER'})
    currency = models.ForeignKey(Currency, on_delete=models.RESTRICT, related_name="buildings")

    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.building_name}"

class Floor(models.Model):
    floor_name = models.CharField(max_length=20)
    floor_code = models.CharField(max_length=5)
    floor_number = models.CharField(max_length=5)
    building = models.ForeignKey(Building, on_delete=models.CASCADE,related_name="floors")

    class Meta:
        # La combinación de edificio y número de piso debe ser única
        unique_together = ('building', 'floor_number')

    def __str__(self):
        return f"{self.building.building_name} - {self.floor_name}"

class Property(models.Model):
    PROPERTY_TYPES = (
        ('LOCAL', 'Local'),
        ('OFFICE', 'Oficina'),
        ('STAND', 'Stand'),
    )
    PROPERTY_STATE = (
        ('AVAILABLE', 'Disponible'),
        ('OCCUPIED', 'Ocupado'),
        ('UNAVAILABLE', 'No Operativo'),
        ('MAINTENANCE', 'En Mantenimiento'),
    )
    building = models.ForeignKey(Building, on_delete=models.CASCADE, related_name="properties")
    property_type = models.CharField(max_length=20, choices=PROPERTY_TYPES)
    property_number = models.CharField(max_length=20, null=True, blank=True, help_text="Ej: Ofic-01, Local-2")
    property_state = models.CharField(max_length=30, choices=PROPERTY_STATE, default="AVAILABLE")
    floor = models.ForeignKey(Floor, on_delete=models.RESTRICT, null=True, related_name="properties")

    class Meta:
        verbose_name_plural = "Properties"
        unique_together = ("property_type", "property_number", "floor")

    @property
    def is_occupied(self):
        if self.property_state == "OCCUPIED":
            return True
        return False
    
    @property
    def property_label(self):
        return f"{self.get_property_type_display()} {self.property_number} - {self.floor.floor_code}"

    def __str__(self):
        return f"{self.property_label}"

class Price(models.Model):
    PRICES_TYPE_CHOICE = (
        ('RENT', "Arrendamiento"),
        ('MAINTENANCE', 'Servicios'),
        ('SECURITY', 'Vigilancia'),
        ('LATE_PAYMENT', 'Mora'),
        ('OTHER', 'Otros'),
    )
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="prices")
    type = models.CharField(max_length=20, choices=PRICES_TYPE_CHOICE)
    price = models.DecimalField(decimal_places=2, max_digits=20)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('property', 'type')

    def __str__(self):
        return f"{self.property.property_number} - {self.get_type_display()}: {self.price}"

