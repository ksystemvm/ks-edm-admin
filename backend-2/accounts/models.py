# apps\api-edm-admin\accounts\models.py

from django.contrib.auth.models import AbstractUser
from django.db import models
from .managers import UserManager

class User(AbstractUser):
    class Roles(models.TextChoices):
        ADMIN = 'ADMIN', 'Administrador'
        MANAGER = 'MANAGER', 'Gerente'
        STAFF = 'STAFF', 'Empleado'
        USER = 'USER', 'Usuario'
        OWNER = 'OWNER', 'Propietario'
        AUDITOR = 'AUDITOR', 'Auditor'
        PROFESSIONAL = 'PROFESSIONAL', 'Profesional'

    role = models.CharField(max_length=20, choices=Roles.choices, default=Roles.USER)
    phone = models.CharField(max_length=20, blank=True, null=True)

    objects = UserManager()

    @property
    def fullname(self):
        return f"{self.first_name} {self.last_name}".strip()
    
    @property
    def fullnameWithRole(self):
        return f"{self.first_name} {self.last_name} - [{self.role}]"

    def __str__(self):
        return f"{self.username} [{self.role}]"


