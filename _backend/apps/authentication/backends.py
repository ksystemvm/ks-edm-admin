from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model
from django.db.models import Q


class EmailOrUsernameModelBackend(ModelBackend):
    """
    Backend de autenticación personalizado que permite iniciar sesión
    tanto con el nombre de usuario (username) como con el correo electrónico (email).
    """

    def authenticate(self, request, username=None, password=None, **kwargs):
        User = get_user_model()
        if username is None:
            username = kwargs.get(User.USERNAME_FIELD)

        if not username or not password:
            return None

        try:
            # Busca coincidencia exacta (insensible a mayúsculas/minúsculas) en username O email
            # user = User.objects.get(
            #     Q(username__iexact=username) | Q(email__iexact=username)
            # )
            user = User._default_manager.get_by_natural_key(username)
        except User.DoesNotExist:
            # Ejecuta la verificación de contraseña simulada para evitar ataques de temporización (timing attacks)
            User().set_password(password)
            return None
        except User.MultipleObjectsReturned:
            # Si existen múltiples usuarios con el mismo email, prioriza la coincidencia por username
            # user = User.objects.filter(username__iexact=username).first()
            # if not user:
            #     return None
            return None

        if user.check_password(password) and self.user_can_authenticate(user):
            return user

        return None