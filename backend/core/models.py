# core/models.py
from datetime import datetime
from django.db import models


class TimeStampedModel(models.Model):
    """
    Modelo abstracto que registra automáticamente la fecha de creación
    y última actualización de cualquier registro.
    """
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Fecha de Creación"
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name="Fecha de Actualización"
    )

    class Meta:
        abstract = True


class CompanyScopedModel(TimeStampedModel):
    """
    Modelo abstracto para todas las entidades que pertenecen a una empresa específica.
    Garantiza el aislamiento de datos (Multi-Tenancy) a nivel de tabla.
    """
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='%(app_label)s_%(class)s_set',
        verbose_name="Empresa"
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name="Estado Activo"
    )

    class Meta:
        abstract = True