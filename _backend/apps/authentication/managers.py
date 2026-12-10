from django.contrib.auth.models import BaseUserManager
from django.db.models import Q

class CustomUserManager(BaseUserManager):

    def create_user(self, username, email, password=None, **extra_fields):
        if not username:
            raise ValueError("El nombre de usuario es obligatorio.")
        if not email:
            raise ValueError("El correo electrónico es obligatorio.")

        email = self.normalize_email(email)
        username = username.strip()

        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("role", 'ADMIN')

        return self.create_user(username, email, password, **extra_fields)

    def get_by_natural_key(self, login_identifier):
        return self.get(
            Q(username__iexact=login_identifier) | Q(email__iexact=login_identifier)
        )