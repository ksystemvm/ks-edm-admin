from django.db import models
from apps.companies.models import Company

class PersonTypes(models.TextChoices):
    CLIENT = 'CLIENT', 'Cliente'
    ADMINISTRATOR = 'ADMINISTRATOR', 'Administrador'
    PROVIDER = 'PROVIDER', 'Proveedor'
    OWNER = 'OWNER', 'Propietario'
    WORKER = 'WORKER', 'Trabajador'


class Person(models.Model):
    """
    Registro centralizado de personas físicas dentro del sistema.
    """
    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name="people", 
        verbose_name="Empresa"
    )
    first_name = models.CharField(max_length=100, verbose_name="Nombre(s)")
    last_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Apellido(s)")
    personal_id = models.CharField(max_length=30, blank=True, null=True, unique=True, verbose_name="Documento de Identidad", help_text="Cédula, RIF o Pasaporte")
    phone = models.CharField(max_length=30, blank=True, null=True, verbose_name="Teléfono")
    email = models.EmailField(unique=True, blank=True, null=True, verbose_name="Correo Electrónico")
    person_type = models.CharField(max_length=20, choices=PersonTypes.choices, default=PersonTypes.CLIENT, verbose_name="Tipo de Persona")
    is_active = models.BooleanField(default=True, verbose_name="Activo")   
    address = models.TextField(blank=True, null=True, verbose_name="Dirección de Habitación")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "person"
        verbose_name = "Persona"
        verbose_name_plural = "Personas"

    @property
    def full_name(self):
        if self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name
    
    @property
    def person_label(self):
        return f"{self.full_name} | {self.personal_id}"

    def __str__(self):
        return self.person_label


class Tenant(models.Model):
    """
    Representa a la empresa o entidad que alquila el local/oficina.
    """
    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name='tenants', 
        verbose_name="Empresa Gestora"
    )
    legal_representative = models.ForeignKey(
        Person, 
        on_delete=models.PROTECT, 
        related_name='tenancies', 
        verbose_name="Representante Legal"
    )

    business_name = models.CharField(max_length=150, verbose_name="Razón Social")
    tax_id = models.CharField(max_length=30, verbose_name="Identificación Fiscal")
    fiscal_address = models.TextField(null=True, blank=True, verbose_name="Dirección Fiscal")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono de Contacto")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo Electrónico")
    is_corporate = models.BooleanField(default=True, verbose_name="¿Es Persona Jurídica?")
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "tenant"
        verbose_name = "Arrendatario / Inquilino"
        verbose_name_plural = "Arrendatarios / Inquilinos"


    def __str__(self):
        return f"{self.business_name} [{self.tax_id}]"
    

class Provider(models.Model):
    """
    Representa a empresas proveedoras de servicios y productos.
    """
    company = models.ForeignKey(
        Company, 
        on_delete=models.CASCADE, 
        related_name='providers', 
        verbose_name="Empresa Gestora"
    )
    contact_person = models.ForeignKey(
        Person, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='provided_services', 
        verbose_name="Persona de Contacto"
    )
    name = models.CharField(max_length=150, verbose_name="Nombre o Razón Social del Proveedor")
    tax_id = models.CharField(max_length=30, verbose_name="Identificación Fiscal")
    service_type = models.CharField(max_length=100, verbose_name="Tipo de Servicio Prestado (ej. Agua, Vigilancia)")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "provider"
        verbose_name = "Proveedor de Servicio"
        verbose_name_plural = "Proveedores de Servicios"

    def __str__(self):
        return f"{self.name} - {self.service_type}"





