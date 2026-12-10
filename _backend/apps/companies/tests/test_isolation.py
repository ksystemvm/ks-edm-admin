import pytest
from rest_framework import status
from rest_framework.test import APIClient
from apps.authentication.models import User, UserRole
from apps.building.models import Building


@pytest.mark.django_db
class TestMultiCompanyIsolation:
    """Asegura la estricta separación de datos entre distintas empresas del sistema."""

    def test_user_cannot_access_other_company_building(self, company_a, company_b):
        """Un administrador de la Empresa A no debe ver edificios de la Empresa B."""
        building_b = Building.objects.create(
            company=company_b,
            name="Torre Beta",
            code="TB-01",
            address="Av. Principal"
        )

        user_a = User.objects.create_user(
            username="admin_alfa_iso",
            email="admin@alfa.com",
            password="Password123!",
            role=UserRole.ADMIN,
            company=company_a
        )

        client = APIClient()
        client.force_authenticate(user=user_a)

        # Consultar la lista general de edificios
        url_list = '/api/v1/buildings/'
        response_list = client.get(url_list)

        assert response_list.status_code == status.HTTP_200_OK
        # La lista no debe incluir el edificio de la Empresa B
        building_ids = [item['id'] for item in response_list.data['results']]
        assert building_b.id not in building_ids