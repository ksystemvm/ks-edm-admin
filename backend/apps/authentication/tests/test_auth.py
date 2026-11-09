# import pytest
# from django.urls import reverse
# from rest_framework import status
# from apps.authentication.models import UserRole


# @pytest.mark.django_db
# class TestAuthenticationJWT:
#     """Suite de pruebas para el endpoint de obtención de Tokens JWT."""

#     def test_login_success(self, api_client, admin_user_company_a):
#         """Verifica que un usuario activo reciba tokens de acceso y datos de perfil al autenticarse."""
#         url = reverse('token_obtain_pair')
#         payload = {
#             'username': 'admin_alfa',
#             'password': 'Password123!'
#         }
#         response = api_client.post(url, payload, format='json')

#         assert response.status_code == status.HTTP_200_OK
#         assert 'access' in response.data
#         assert 'refresh' in response.data
#         assert response.data['user']['username'] == 'admin_alfa'
#         assert response.data['user']['role'] == UserRole.ADMIN

#     def test_login_invalid_password(self, api_client, admin_user_company_a):
#         """Garantiza que una contraseña incorrecta devuelva un error 401."""
#         url = reverse('token_obtain_pair')
#         payload = {
#             'username': 'admin_alfa',
#             'password': 'WrongPassword123'
#         }
#         response = api_client.post(url, payload, format='json')

#         assert response.status_code == status.HTTP_401_UNAUTHORIZED

#     def test_login_inactive_user(self, api_client, admin_user_company_a):
#         """Verifica que un usuario deshabilitado no pueda obtener un token de acceso."""
#         admin_user_company_a.is_active = False
#         admin_user_company_a.save()

#         url = reverse('token_obtain_pair')
#         payload = {
#             'username': 'admin_alfa',
#             'password': 'Password123!'
#         }
#         response = api_client.post(url, payload, format='json')

#         assert response.status_code == status.HTTP_401_UNAUTHORIZED