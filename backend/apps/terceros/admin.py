from django.contrib import admin
from apps.terceros.models import (
    Beneficiario, CategoriaBeneficiario, Cliente, Contacto
)

@admin.register(CategoriaBeneficiario)
class CategoriaBeneficiarionAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'nombre',
        'descripcion'
    )
    list_editable = (
        'nombre',
        
    )