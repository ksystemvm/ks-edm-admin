from django.db import models
from django.utils.translation import gettext_lazy as _
from datetime import datetime


class Currency(models.Model):
    """
    Modelo para registrar las monedas aceptadas en el sistema (ej. USD, EUR, BS).
    """
    POSITION = [
        ('left', 'Izquierda'),
        ('right', 'Derecha')
    ]
    code = models.CharField(max_length=3, unique=True, verbose_name="Código", help_text="Ej: USD / EUR / VES")
    name = models.CharField(max_length=100, verbose_name="Nombre de la Moneda")
    symbol = models.CharField(max_length=6, verbose_name="Símbolo")
    position = models.CharField(max_length=10, choices=POSITION, verbose_name="Posición", default='left')
    is_base = models.BooleanField(default=False, verbose_name="Moneda Principal")
    is_active = models.BooleanField(default=True, verbose_name="Activa")

    class Meta:
        db_table = 'currencies'
        verbose_name = "Moneda"
        verbose_name_plural = "Monedas"

    def __str__(self):
        return f"{self.code}"


class Company(models.Model):
    """
    Modelo que representa a las empresas administradoras de los inmuebles.
    """
    name = models.CharField(max_length=150, verbose_name="Nombre o Razón Social")
    tax_id = models.CharField(max_length=20, unique=True, verbose_name="Identificación Fiscal / RIF")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo Electrónico")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono")
    address = models.TextField(verbose_name="Dirección Fiscal")
    logo = models.ImageField(upload_to="companies/logos/", blank=True, null=True, verbose_name="Logo")
    is_active = models.BooleanField(default=True, verbose_name="Estado Activo")
    currency = models.ForeignKey(Currency, null=True, on_delete=models.PROTECT, related_name="companies", verbose_name="Moneda")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'companies'
        verbose_name = "Empresa"
        verbose_name_plural = "Empresas"

    def __str__(self):
        return self.name


class ExchangeRate(models.Model):
    """
    Histórico de tasas de cambio entre monedas para una empresa específica o global.
    """
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="exchange_rates", verbose_name="Empresa")
    from_currency = models.ForeignKey(Currency, on_delete=models.CASCADE, related_name="rates_from", verbose_name="Moneda Origen")
    to_currency = models.ForeignKey(Currency, on_delete=models.CASCADE, related_name="rates_to", verbose_name="Moneda Desino")
    date = models.DateTimeField(default=datetime.now(), verbose_name="Fecha")
    rate = models.DecimalField(
        max_digits=12, decimal_places=4, default=1.0000, 
        verbose_name="Tasa de Cambio"
    )

    class Meta:
        db_table = 'exchange_rates'
        verbose_name = "Tasa de Cambio"
        verbose_name_plural = "Tasas de Cambio"
        ordering = ('-date',)

    def __str__(self):
        fdate = self.date.strftime("%d/%m/%Y") if self.date else ""
        base = self.from_currency.iso if self.from_currency else "N/A"
        exchange = self.to_currency.iso if self.to_currency else "N/A"
        return f"{fdate} - {base}/{exchange} ({self.rate})"

