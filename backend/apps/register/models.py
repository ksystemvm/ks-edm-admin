from django.db import models
from config.models import CompanyScopedModel
from apps.companies.models import Company

class PersonTypes(models.TextChoices):
    CLIENT = 'CLIENT', 'Cliente'
    ADMINISTRATOR = 'ADMINISTRATOR', 'Administrador'
    PROVIDER = 'PROVIDER', 'Proveedor'
    OWNER = 'OWNER', 'Propietario'
    WORKER = 'WORKER', 'Trabajador'


# ================================================================================
# PERSONA NATURAL (ADMINISTRADOR / CLIENTE [INQUILINO] / PROVEEDOR / PROPIETARIO)
# ================================================================================

class Person(CompanyScopedModel):
    """Registro centralizado de personas físicas dentro del sistema."""
    first_name = models.CharField(max_length=100, verbose_name="Nombre(s)")
    last_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Apellido(s)")
    personal_id = models.CharField(max_length=30, verbose_name="Documento de Identidad", help_text="Cédula, RIF o Pasaporte")
    phone = models.CharField(max_length=30, blank=True, null=True, verbose_name="Teléfono")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo Electrónico")
    person_type = models.CharField(max_length=20, choices=PersonTypes.choices, default=PersonTypes.CLIENT, verbose_name="Tipo de Persona")
    address = models.TextField(blank=True, null=True, verbose_name="Dirección de Habitación")
    
    class Meta:
        db_table = "person"
        verbose_name = "Persona"
        verbose_name_plural = "Personas"
        ordering = ['first_name', 'last_name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'personal_id'],
                name='unique_person_personal_id_per_company'
            )
        ]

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


# =========================================================================
# INQUILINO: Representa a la empresa o entidad que alquila el local/oficina
# =========================================================================

class Tenant(CompanyScopedModel):
    """Representa a la empresa o entidad que alquila el local/oficina."""
    legal_representative = models.ForeignKey(
        Person, 
        on_delete=models.PROTECT, 
        related_name='tenancies', 
        verbose_name="Representante Legal"
    )
    business_name = models.CharField(max_length=150, verbose_name="Razón Social")
    tax_id = models.CharField(max_length=30, verbose_name="Identificación Fiscal")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono de Contacto")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo Electrónico")
    is_corporate = models.BooleanField(default=True, verbose_name="¿Es Persona Jurídica?")

    class Meta:
        db_table = "tenant"
        verbose_name = "Arrendatario / Inquilino"
        verbose_name_plural = "Arrendatarios / Inquilinos"
        ordering = ['business_name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'tax_id'],
                name='unique_tenant_tax_id_per_company'
            )
        ]

    def __str__(self):
        return f"{self.business_name} [{self.tax_id}]"


# =====================================================================
# PROVEEDOR: Representa a empresas proveedoras de servicios y productos
# =====================================================================

class ProviderCategory(CompanyScopedModel):
    """Categorías configurables de proveedores por empresa."""
    name = models.CharField(max_length=100, verbose_name="Nombre de la Categoría")
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name="Descripción")

    class Meta:
        db_table = "provider_category"
        verbose_name = "Categoría de Proveedor"
        verbose_name_plural = "Categorías de Proveedores"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'name'],
                name='unique_provider_category_per_company'
            )
        ]

    def __str__(self):
        return self.name


class Provider(CompanyScopedModel):
    """Representa a empresas proveedoras de servicios y productos."""
    category = models.ForeignKey(
        ProviderCategory,
        on_delete=models.PROTECT,
        related_name='providers',
        verbose_name="Categoría / Tipo de Servicio",
        null=True,
        blank=True
    )
    contact_person = models.ForeignKey(
        Person, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='provider_contact', 
        verbose_name="Contacto"
    )
    name = models.CharField(max_length=150, verbose_name="Razón Social")
    tax_id = models.CharField(max_length=30, verbose_name="Identificación Fiscal")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo de Facturación / Contacto")
    address = models.TextField(blank=True, null=True, verbose_name="Dirección Fiscal")

    class Meta:
        db_table = "provider"
        verbose_name = "Proveedor"
        verbose_name_plural = "Proveedores"
        ordering = ['name']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'tax_id'],
                name='unique_provider_tax_id_per_company'
            )
        ]

    def __str__(self):
        category_name = f" - {self.category.name}" if self.category else ""
        return f"{self.name}{category_name}"





