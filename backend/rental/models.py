from django.db import models
from register import models as r
# Create your models here.

class Rental(models.Model):
    """ Modelo de datos para los Arrendamientos"""
    tenant = models.ForeignKey(r.Tenant, on_delete=models.RESTRICT, related_name="tenant_rental")
    property = models.ForeignKey(r.Property, on_delete=models.RESTRICT, related_name="property_rental")
    date_entry = models.DateField(null=True, blank=True)
    date_discharge = models.DateField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class CategoryOperations(models.Model):
    """ Modelo de datos para las Categorías """
    OPERATION_TYPE_CHOICE = (
        ('INCOME', 'Ingreso'),
        ('EXPENSES', 'Egreso'),
    )
    category = models.CharField(max_length=30)
    operation_type = models.CharField(max_length=15, choices=OPERATION_TYPE_CHOICE)

class RentalDetail(models.Model):
    rental = models.ForeignKey(Rental, on_delete=models.RESTRICT, related_name="rental_details")
    period = models.CharField(max_length=8)
    prices = models.DecimalField(max_digits=10, decimal_places=2)
    pending = models.DecimalField(max_digits=10, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

class Operations(models.Model):
    """ Modelo de datos para las Operaciones de Ingresos y Egresos """
    rental = models.ForeignKey(Rental, on_delete=models.RESTRICT, related_name="rental_operations")
    serie = models.CharField(max_length=8)
    number = models.IntegerField()
    category = models.ForeignKey(CategoryOperations, on_delete=models.RESTRICT, related_name="category_operations")
    operation_datetime = models.DateTimeField(blank=True, null=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.ForeignKey(r.Currency, on_delete=models.RESTRICT, related_name="currency_operations")
    paid = models.DecimalField(max_digits=20, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)



