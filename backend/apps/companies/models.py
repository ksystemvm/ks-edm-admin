from decimal import Decimal
from django.conf import settings
from django.db import models, transaction
from django.utils.translation import gettext_lazy as _
from django.core.exceptions import ValidationError
from django.utils import timezone
from datetime import datetime
from core.models import CompanyScopedModel, TimeStampedModel
from apps.authentication.models import UserRole


class Company(TimeStampedModel):
    """Modelo que representa a las empresas administradoras de los inmuebles."""
    name = models.CharField(max_length=150, verbose_name="Nombre o Razón Social")
    tax_id = models.CharField(max_length=20, unique=True, verbose_name="Identificación Fiscal / RIF")
    email = models.EmailField(blank=True, null=True, verbose_name="Correo Electrónico")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono")
    address = models.TextField(verbose_name="Dirección Fiscal")
    logo = models.ImageField(upload_to="companies/logos/", blank=True, null=True, verbose_name="Logo")
    sign = models.ImageField(upload_to="companies/signs/", blank=True, null=True, verbose_name="Firma")
    is_active = models.BooleanField(default=True, verbose_name="Estado Activo")

    users = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through='CompanyMember',
        related_name='companies',
        verbose_name="Usuarios Asociados"
    )
    
    class Meta:
        db_table = 'companies'
        verbose_name = "Empresa"
        verbose_name_plural = "Empresas"

    def __str__(self):
        return self.name


class CompanyMember(CompanyScopedModel):
    """Membresía y rol de un usuario dentro de una empresa."""

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='memberships',
        verbose_name="Empresa"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='company_memberships',
        verbose_name="Usuario"
    )
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.SELLER,
        verbose_name="Rol en la Empresa"
    )

    class Meta:
        db_table = 'company_members'
        verbose_name = "Miembro de Empresa"
        verbose_name_plural = "Miembros de Empresas"
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'user'],
                name='unique_user_membership_per_company'
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.company.name} ({self.get_role_display()})"


class Currency(CompanyScopedModel):
    """
    Modelo para registrar las monedas aceptadas en el sistema (ej. USD, EUR, BS).
    """
    code = models.CharField(max_length=3, unique=True, verbose_name="Código", help_text="Ej: USD / EUR / VES")
    name = models.CharField(max_length=100, verbose_name="Nombre de la Moneda")
    symbol = models.CharField(max_length=6, verbose_name="Símbolo")
    is_base = models.BooleanField(default=False, verbose_name="Moneda Principal")
    
    class Meta:
        db_table = 'currencies'
        verbose_name = "Moneda"
        verbose_name_plural = "Monedas"
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'code'], name='unique_currency_code_per_company'
            ),
            models.UniqueConstraint(
                fields=['company', 'is_base'],
                condition=models.Q(is_base=True),
                name='unique_base_currency_per_company',
            )
        ]

    def clean(self):
        super().clean()
        if not self.is_base and self.pk:
            was_base = Currency.objects.filter(
                pk=self.pk, company=self.company, is_base=True
            ).exists()
            if was_base:
                raise ValidationError(
                    'No puedes desmarcar la moneda base directamente. '
                    'Debes seleccionar otra moneda de esta empresa y marcarla como Moneda Base.'
                )

    def save(self, *args, **kwargs):
        if self.is_base:
            with transaction.atomic():
                Currency.objects.filter(company=self.company, is_base=True).exclude(pk=self.pk).update(
                    is_base=False
                )
                super().save(*args, **kwargs)
        else:
            super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} {"(Base)" if self.is_base else ""}".strip()


class ExchangeRateManager(models.Manager):

    def get_rate(self, company, from_currency, to_currency, on_date=None):
        
        if from_currency == to_currency:
            return Decimal('1.000000')

        if on_date is None:
            on_date = timezone.localdate()

        direct = (
            self.filter(
                company=company,
                from_currency=from_currency,
                to_currency=to_currency,
                date__lte=on_date,
            )
            .order_by('-date')
            .first()
        )
        if direct:
            return direct.rate

        inverse = (
            self.filter(
                company=company,
                from_currency=to_currency,
                to_currency=from_currency,
                date__lte=on_date,
            )
            .order_by('-date')
            .first()
        )
        if inverse:
            return (Decimal('1') / inverse.rate).quantize(Decimal('0.000001'))

        base_currency = company.currencies.filter(is_base=True).first()
        if (
            base_currency
            and from_currency != base_currency
            and to_currency != base_currency
        ):
            rate_from_to_base = self.get_rate(
                company, from_currency, base_currency, on_date
            )
            rate_base_to_to = self.get_rate(
                company, base_currency, to_currency, on_date
            )
            return (rate_from_to_base * rate_base_to_to).quantize(Decimal('0.000001'))

        raise ValueError(
            f'No se encontró una tasa de cambio entre {from_currency.code} y {to_currency.code} '
            f'para {company} en o antes del {on_date}.'
        )


class ExchangeRate(CompanyScopedModel):
    """
    Histórico de tasas de cambio entre monedas para una empresa específica o global.
    """
    from_currency = models.ForeignKey(
        Currency, 
        on_delete=models.CASCADE, 
        related_name="rates_from", 
        verbose_name="Moneda Origen"
    )
    to_currency = models.ForeignKey(
        Currency, 
        on_delete=models.CASCADE, 
        related_name="rates_to", 
        verbose_name="Moneda Desino"
    )
    rate = models.DecimalField(
        max_digits=18, 
        decimal_places=6, 
        # default=1.000000,
        verbose_name="Tasa de Cambio"
    )
    date = models.DateField(
        default=timezone.localdate, 
        verbose_name="Fecha",
        db_index=True,
    )

    objects = ExchangeRateManager()

    class Meta:
        db_table = 'exchange_rates'
        verbose_name = "Tasa de Cambio"
        verbose_name_plural = "Tasas de Cambio"
        ordering = ['-date', 'company', 'from_currency__code']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'from_currency', 'to_currency', 'date'],
                name='unique_rate_per_company_pair_date',
            ),
            models.CheckConstraint(
                condition=models.Q(rate__gt=Decimal('0')),
                name="company_rate_must_be_positive",
            )
        ]

    def clean(self):
        super().clean()

        if (
            self.from_currency_id
            and self.to_currency_id
            and self.from_currency_id == self.to_currency_id
        ):
            raise ValidationError(
                'La moneda de origen y la moneda de destino no pueden ser la misma.'
            )

        if self.rate is not None and self.rate <= Decimal('0'):
            raise ValidationError({'rate': 'La tasa de cambio debe ser mayor a cero.'})

        if self.company_id and self.from_currency_id and self.to_currency_id:
            if self.from_currency.company_id != self.company_id:
                raise ValidationError({
                    'from_currency': (
                        f'La moneda {self.from_currency.code} no pertenece a la empresa'
                        ' seleccionada.'
                    )
                })
        if self.to_currency.company_id != self.company_id:
            raise ValidationError({
                'to_currency': (
                    f'La moneda {self.to_currency.code} no pertenece a la empresa'
                    ' seleccionada.'
                )
            })

    def __str__(self):
        return (
            f'{self.company}: 1 {self.from_currency.code} = {self.rate}'
            f' {self.to_currency.code} ({self.date})'
        )