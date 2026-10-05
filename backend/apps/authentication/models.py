from django.contrib.auth.models import AbstractUser
from django.db import models
from .managers import UserManager
from apps.companies.models import Company

class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', 'Administrador'
    SUPERVISOR = 'SUPERVISOR', 'Supervisor'
    SELLER = 'SELLER', 'Vendedor'
    USER = 'USER', 'Usuario'

class User(AbstractUser):
    """
    Modelo de usuario personalizado adaptado a roles dentro de la plataforma.
    """
    company = models.ForeignKey(
        Company, on_delete=models.SET_NULL, null=True, blank=True, 
        related_name='users', verbose_name="Empresa Asignada"
    )
    phone = models.CharField(
        max_length=20, blank=True, null=True, verbose_name="Teléfono"
    )
    role = models.CharField(
        max_length=20, choices=UserRole.choices, default=UserRole.USER, verbose_name="Rol del Usuario"
    )

    objects = UserManager()

    class Meta:
        db_table = 'users'
        verbose_name = "Usuario"
        verbose_name_plural = "Usuarios"

    @property
    def fullname(self):
        if self.first_name:
            return f"{self.first_name} {self.last_name}".strip()
        return self.username

    def __str__(self):
        return self.fullname
        # return f"{self.username} ({self.email}) [{self.get_role_display}]"

