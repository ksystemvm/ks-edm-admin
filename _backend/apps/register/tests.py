from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.authentication.models import User, UserRole
from apps.companies.models import Company, CompanyMember
from apps.register.models import Person, PersonTypes


class MultiTenancyIsolationAPITests(APITestCase):
    def setUp(self):
        # 1. Empresas
        self.company_a = Company.objects.create(name="Empresa Inmuebles A", tax_id="J-11111111-1")
        self.company_b = Company.objects.create(name="Empresa Inmuebles B", tax_id="J-22222222-2")

        # 2. Usuarios
        self.user_a = User.objects.create_user(
            username="user_a",
            email="user_a@test.com",
            password="Password123!"
        )
        self.user_b = User.objects.create_user(
            username="user_b",
            email="user_b@test.com",
            password="Password123!"
        )

        # 3. Membresías
        CompanyMember.objects.create(
            company=self.company_a,
            user=self.user_a,
            role=UserRole.ADMIN,
            is_active=True
        )
        CompanyMember.objects.create(
            company=self.company_b,
            user=self.user_b,
            role=UserRole.ADMIN,
            is_active=True
        )

        # 4. Registros iniciales
        self.person_a = Person.objects.create(
            company=self.company_a,
            first_name="Carlos",
            last_name="Perez",
            personal_id="V-11111111",
            email="carlos@correo.com",
            person_type=PersonTypes.CLIENT
        )
        self.person_b = Person.objects.create(
            company=self.company_b,
            first_name="Maria",
            last_name="Gomez",
            personal_id="V-22222222",
            email="maria@correo.com",
            person_type=PersonTypes.CLIENT
        )

        self.person_url = reverse('register:person-list')

    def test_missing_company_header_returns_bad_request(self):
        """Peticiones sin la cabecera 'x-company-id' son rechazadas con error de validación."""
        self.client.force_authenticate(user=self.user_a)
        response = self.client.get(self.person_url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("x-company-id", str(response.data))

    def test_unauthorized_company_header_returns_forbidden(self):
        """Un usuario que intenta consultar una empresa a la que no pertenece recibe 403."""
        self.client.force_authenticate(user=self.user_a)
        # user_a intenta consultar con el ID de company_b
        response = self.client.get(
            self.person_url,
            HTTP_X_COMPANY_ID=str(self.company_b.id)
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_queryset_returns_only_active_company_records(self):
        """El listado solo devuelve los registros pertenecientes a la empresa especificada."""
        self.client.force_authenticate(user=self.user_a)
        response = self.client.get(
            self.person_url,
            HTTP_X_COMPANY_ID=str(self.company_a.id)
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Extraer resultados considerando la paginación estándar
        results = response.data.get('results', response.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]['personal_id'], "V-11111111")
        # Confirma que person_b no aparece en la respuesta
        self.assertFalse(any(p['personal_id'] == "V-22222222" for p in results))

    def test_create_record_assigns_company_automatically(self):
        """Al crear un registro mediante la API, la empresa activa se asigna automáticamente."""
        self.client.force_authenticate(user=self.user_a)
        payload = {
            "first_name": "Pedro",
            "last_name": "Infante",
            "personal_id": "V-33333333",
            "email": "pedro@correo.com",
            "person_type": PersonTypes.OWNER
        }
        response = self.client.post(
            self.person_url,
            payload,
            HTTP_X_COMPANY_ID=str(self.company_a.id)
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        new_person = Person.objects.get(personal_id="V-33333333")
        self.assertEqual(new_person.company, self.company_a)

    def test_duplicate_personal_id_allowed_across_different_companies(self):
        """Dos empresas distintas pueden registrar a una persona con el mismo documento."""
        self.client.force_authenticate(user=self.user_b)
        payload = {
            "first_name": "Carlos",
            "last_name": "Perez",
            "personal_id": "V-11111111",  # Mismo personal_id ya existente en company_a
            "email": "carlos_empresa_b@correo.com",
            "person_type": PersonTypes.CLIENT
        }
        response = self.client.post(
            self.person_url,
            payload,
            HTTP_X_COMPANY_ID=str(self.company_b.id)
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Person.objects.filter(personal_id="V-11111111").count(), 2)

    def test_duplicate_personal_id_rejected_in_same_company(self):
        """Una misma empresa no puede registrar dos veces el mismo documento de identidad."""
        self.client.force_authenticate(user=self.user_a)
        payload = {
            "first_name": "Carlos Copia",
            "last_name": "Perez",
            "personal_id": "V-11111111",  # Ya existe en company_a
            "email": "carlos2@correo.com",
            "person_type": PersonTypes.CLIENT
        }
        response = self.client.post(
            self.person_url,
            payload,
            HTTP_X_COMPANY_ID=str(self.company_a.id)
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)