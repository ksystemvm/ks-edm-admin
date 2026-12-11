from django.contrib import admin
from apps.core.models import (
    Moneda, TasaCambio, Usuario
)

@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = (
        'username', 
        'email',
        'first_name',
        'last_name',
        'is_superuser',
        'is_staff',
        'is_active',
        'role',
        'phone',
    )

@admin.register(Moneda)
class MonedaAdmin(admin.ModelAdmin):
    list_display = (
        'codigo',
        'nombre',
        'simbolo',
        'es_moneda_base',
    )

@admin.register(TasaCambio)
class TasaCambioAdmin(admin.ModelAdmin):
    list_display = (
        'moneda_origen',
        'moneda_destino',
        'tasa',
        'fuente',
        'fecha_vigencia',
        'registrado_por',
    )
    ordering = (
        '-fecha_vigencia',
        'moneda_origen',
    )