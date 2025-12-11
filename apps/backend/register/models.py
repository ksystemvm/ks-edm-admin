from django.db import models

# Create your models here.

class CustomerManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(type='CUSTOMER')

class Country(models.Model):
    """ Modelo de datos de los países """
    name = models.CharField(max_length=40, unique=True)
    code = models.CharField(max_length=6, unique=True)

class State(models.Model):
    """ Modelo de datos de los Estados / Provincias """
    name = models.CharField(max_length=40)
    country = models.ForeignKey(Country, on_delete=models.SET_NULL, null=True, blank=True, related_name="country_state")

class Person(models.Model):
    """ Modelo de datos de las Personas """
    PERSON_TYPE_CHOICE = (
        ('OWNER', 'Propietario'),
        ('CUSTOMER', 'Cliente'),
        ('WORKER', 'Trabajador'),
        ('ADMINISTRATOR', 'Administrador')
    )
    is_active = models.BooleanField(default=True)
    type = models.CharField(max_length=20, choices=PERSON_TYPE_CHOICE)
    first_name = models.CharField(max_length=60)
    last_name = models.CharField(max_length=60, blank=True, null=True)
    personal_id = models.CharField(max_length=20, blank=True, null=True)
    address = models.CharField(max_length=200, blank=True, null=True)
    city = models.CharField(max_length=60, blank=True, null=True)
    state = models.ForeignKey(State, on_delete=models.SET_NULL, null=True, related_name="state_building")
    phone = models.CharField(max_length=30, blank=True, null=True)
    birth_date = models.DateField(blank=True, null=True)
    
    # customers = CustomerManager()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.type})"

class Tenant(models.Model):
    """ Modelo de datos de los Arrendatarios """
    is_active = models.BooleanField(default=True)
    company_name = models.CharField(max_length=200, unique=True)
    company_id = models.CharField(max_length=20, blank=True, null=True)
    customer = models.ForeignKey(Person, on_delete=models.RESTRICT, blank=True, null=True, related_name="customer_tenant", limit_choices_to={'type': 'CUSTOMER'})

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Floor(models.Model):
    """ Modelo de datos de los Pisos """
    number = models.CharField(max_length=5, unique=True)
    code = models.CharField(max_length=5, unique=True)
    name = models.CharField(max_length=20, unique=True)

class Property(models.Model):
    """ Modelo de datos de los Inmuebles """
    PROPERTY_CHOICE = (
        ('PREMISES', 'Local Comercial'),
        ('OFFICES', 'Oficina'),
        ('STAND', 'Stand'),
    )
    type = models.CharField(max_length=20, choices=PROPERTY_CHOICE)
    number = models.CharField(max_length=5)
    floor = models.ForeignKey(Floor, on_delete=models.RESTRICT, null=True, related_name="floor_property")

class Price(models.Model):
    """ Modelo de datos de los Precios"""
    PRICES_TYPE_CHOICE = (
        ('CANON', "Arrendamiento"),
        ('SERVICES', 'Services'),
        ('SECURITY', 'Vigilancia'),
    )
    property = models.ForeignKey(Property, on_delete=models.CASCADE, related_name="property_price")
    type = models.CharField(choices=PRICES_TYPE_CHOICE)
    price = models.DecimalField(decimal_places=2, max_digits=10)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Currency(models.Model):
    """ Modelo de datos de las monedas """
    SYMBOL_POSITION_CHOICE = (
        ('LEFT', 'Izquierda'),
        ('RIGHT', 'Derecha'),
    )
    is_active = models.BooleanField(default=True)
    name = models.CharField(max_length=60)
    code = models.CharField(max_length=5)
    symbol = models.CharField(max_length=5)
    position = models.CharField(choices=SYMBOL_POSITION_CHOICE, default='LEFT')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Building(models.Model):
    """ Modelo de datos del Edificio """
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    name = models.CharField(max_length=100)
    owner = models.OneToOneField(Person, on_delete=models.RESTRICT, related_name="owner_building", limit_choices_to={'type': 'OWNER'})
    address = models.CharField(max_length=200)
    currency = models.ForeignKey(Currency, on_delete=models.RESTRICT, related_name="currency_building")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

