from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from .managers import CustomUserManager

class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', 'Administrador'
    SUPERVISOR = 'SUPERVISOR', 'Supervisor'
    SELLER = 'SELLER', 'Vendedor'
    USER = 'USER', 'Usuario'

class User(AbstractBaseUser, PermissionsMixin):
    username = models.CharField(max_length=150, unique=True, verbose_name="Usuario")
    email = models.EmailField(max_length=255, unique=True, verbose_name="Correo Electrónico")
    first_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Nombre(s)")
    last_name = models.CharField(max_length=100, blank=True, null=True, verbose_name="Apellido(s)")
    phone = models.CharField(max_length=20, blank=True, null=True, verbose_name="Teléfono")
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.USER, verbose_name="Rol del Usuario")
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    
    objects = CustomUserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email"]

    class Meta:
        db_table = 'users'
        verbose_name = "Usuario"
        verbose_name_plural = "Usuarios"

    @property
    def fullname(self):
        full = f"{self.first_name or ''} {self.last_name or ''}".strip()
        return full or self.username

    def __str__(self):
        return self.fullname

