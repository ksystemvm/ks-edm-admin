from django.db import models
from django.utils.translation import gettext_lazy as _
from datetime import datetime


class Currency(models.Model):
    POSITION = [
        ('left', 'Izquierda'),
        ('right', 'Derecha')
    ]
    name = models.CharField(max_length=100, verbose_name="Moneda")
    iso = models.CharField(max_length=6, verbose_name="Código ISO")
    symbol = models.CharField(max_length=6, verbose_name="Símbolo")
    position = models.CharField(max_length=10, choices=POSITION, verbose_name="Posición", default='left')
    is_active = models.BooleanField(default=True, verbose_name="Activa")

    class Meta:
        db_table = 'currencies'
        verbose_name = "Moneda"
        verbose_name_plural = "Monedas"
        ordering = ('iso', 'name')

    def __str__(self):
        return f"{self.iso}"


class Company(models.Model):
    """Modelo para representar cada empresa en el sistema multi-empresa."""
    name = models.CharField(max_length=150, verbose_name="Nombre de la Empresa")
    tax_id = models.CharField(max_length=20, unique=True, verbose_name="Identificación Fiscal / RIF")
    email = models.EmailField(verbose_name="Correo Electrónico")
    phone = models.CharField(max_length=30, verbose_name="Teléfono")
    address = models.TextField(verbose_name="Dirección Fiscal")
    is_active = models.BooleanField(default=True, verbose_name="Estado Activo")
    currency = models.ForeignKey(Currency, null=True, on_delete=models.PROTECT, related_name="companies")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'companies'
        verbose_name = "Empresa"
        verbose_name_plural = "Empresas"

    def __str__(self):
        return self.name


class ExchangeRate(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="exchange_rates")
    currency_base = models.ForeignKey(Currency, null=True, on_delete=models.PROTECT, related_name="exchange_rates", verbose_name="Moneda Base")
    currency_exchange = models.ForeignKey(Currency, null=True, on_delete=models.PROTECT, related_name="exchange_rates_currency", verbose_name="Moneda de Cambio")
    date = models.DateTimeField(default=datetime.now(), verbose_name="Fecha")
    rate = models.DecimalField(
        max_digits=10, decimal_places=4, default=1.0000, 
        verbose_name="Tasa de Cambio"
    )

    class Meta:
        db_table = 'exchange_rates'
        verbose_name = "Tasa de Cambio"
        verbose_name_plural = "Tasas de Cambio"
        ordering = ('-date', 'currency_base', 'currency_exchange')

    def __str__(self):
        fdate = self.date.strftime("%d/%m/%Y") if self.date else ""
        base = self.currency_base.iso if self.currency_base else "N/A"
        exchange = self.currency_exchange.iso if self.currency_exchange else "N/A"
        return f"{fdate} - {base}/{exchange} ({self.rate})"

