from django.contrib.auth.models import AbstractUser
from django.db import models
from .managers import UserManager
from apps.companies.models import Company

class UserRole(models.TextChoices):
    ADMINISTRATOR = 'ADMIN', 'Administrador'
    OWNER = 'OWNER', 'Propietario'
    MANAGER = 'MANAGER', 'Gerente'
    SUPERVISOR = 'SUPERVISOR', 'Supervisor'
    SALESPERSON = 'SALESPERSON', 'Vendedor'
    CUSTOMER = 'CUSTOMER', 'Cliente'
    STAFF = 'STAFF', 'Empleado'
    USER = 'USER', 'Usuario'

class User(AbstractUser):
    """Usuario personalizado para soportar multi-empresa y roles."""
    company = models.ForeignKey(
        Company, on_delete=models.CASCADE, null=True, blank=True, 
        related_name='users', verbose_name="Empresa"
    )
    phone = models.CharField(
        max_length=20, blank=True, null=True, verbose_name="Teléfono"
    )
    role = models.CharField(
        max_length=20, choices=UserRole.choices, default=UserRole.USER, verbose_name="Rol"
    )

    objects = UserManager()

    @property
    def fullname(self):
        return f"{self.first_name} {self.last_name}".strip()

    def __str__(self):
        return f"{self.username} ({self.email}) [{self.get_role_display}]"

    class Meta:
        db_table = 'users'
        verbose_name = "Usuario"
        verbose_name_plural = "Usuarios"