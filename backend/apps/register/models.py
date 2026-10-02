from django.db import models
from apps.companies.models import Company

class PersonDocTypes(models.TextChoices):
    V = 'V', 'Venezolano (V)'
    E = 'E', 'Extranjero (E)'
    P = 'P', 'Pasaporte (P)'

class CompanyDocTypes(models.TextChoices):
    J = 'J', 'Jurídico'
    G = 'G', 'Gubernamental'

class PersonTypes(models.TextChoices):
    OWNER = 'OWNER', 'Propietario'
    CUSTOMER = 'CUSTOMER', 'Cliente'
    WORKER = 'WORKER', 'Trabajador'
    ADMINISTRATOR = 'ADMINISTRATOR', 'Administrador'
    PROVIDER = 'PROVIDER', 'Proveedor'


class Person(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, verbose_name="Empresa")

    type = models.CharField(max_length=20, choices=PersonTypes, default=PersonTypes.CUSTOMER, verbose_name="Tipo de Contacto")
    doc_type = models.CharField(max_length=2, choices=PersonDocTypes, default=PersonDocTypes.V, verbose_name="Tipo de Documento")
    personal_id = models.CharField(max_length=20, blank=True, null=True, unique=True, verbose_name="Documento", help_text="Cédula, RIF o Pasaporte")
    first_name = models.CharField(max_length=100, verbose_name="Nombre(s)")
    last_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Apellido(s)")
    email = models.EmailField(unique=True, blank=True, null=True, verbose_name="Correo Electrónico")
    phone = models.CharField(max_length=30, blank=True, null=True, verbose_name="Teléfono")

    is_active = models.BooleanField(default=True, verbose_name="Activo")
    
    address = models.TextField(blank=True, null=True, verbose_name="Dirección de Domicilio")
    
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
        return self.person_label


class Tenant(models.Model):
    person = models.OneToOneField(Person, on_delete=models.CASCADE, verbose_name="Inquilino", related_name="tenant_profile")

    name = models.CharField(max_length=200, blank=True, null=True, verbose_name="Razón Social", help_text="Válido si el arrendatario es persona jurídica")
    tax_id = models.CharField(max_length=20, blank=True, null=True, verbose_name="RIF")

    notes = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name if self.name else self.person.full_name


class Provider(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT, verbose_name="Empresa")

    name = models.CharField(max_length=200, verbose_name="Nombre del Proveedor")
    tax_id = models.CharField(max_length=20, blank=True, null=True, verbose_name="RIF")
    address = models.TextField(blank=True, null=True, verbose_name="Dirección")
    email = models.EmailField(unique=True, blank=True, null=True, verbose_name="Correo Electrónico")
    phone = models.CharField(max_length=30, blank=True, null=True, verbose_name="Teléfono")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)




