from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.authentication.models import User, UserRole
from apps.companies.models import Company, CompanyMember


class CompanyMembershipAPITests(APITestCase):
    def setUp(self):
        # 1. Usuarios del sistema
        self.superadmin = User.objects.create_superuser(
            username="superadmin",
            email="superadmin@test.com",
            password="Password123!"
        )
        self.admin_company_a = User.objects.create_user(
            username="admin_a",
            email="admin_a@test.com",
            password="Password123!"
        )
        self.member_user = User.objects.create_user(
            username="employee_1",
            email="employee1@test.com",
            password="Password123!"
        )
        self.foreign_user = User.objects.create_user(
            username="foreign_user",
            email="foreign@test.com",
            password="Password123!"
        )

        # 2. Empresas
        self.company_a = Company.objects.create(
            name="Inmobiliaria Alfa",
            tax_id="J-12345678-0"
        )
        self.company_b = Company.objects.create(
            name="Inmobiliaria Beta",
            tax_id="J-87654321-0"
        )

        # 3. Membresías iniciales
        self.admin_membership = CompanyMember.objects.create(
            company=self.company_a,
            user=self.admin_company_a,
            role=UserRole.ADMIN,
            is_active=True
        )
        self.foreign_membership = CompanyMember.objects.create(
            company=self.company_b,
            user=self.foreign_user,
            role=UserRole.ADMIN,
            is_active=True
        )

        # URLs de endpoints
        self.members_url_a = reverse('companies:company-members', kwargs={'pk': self.company_a.pk})

    def test_admin_can_list_company_members(self):
        """Un administrador de la empresa puede consultar su lista de colaboradores."""
        self.client.force_authenticate(user=self.admin_company_a)
        response = self.client.get(self.members_url_a)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['user'], self.admin_company_a.id)

    def test_foreign_user_cannot_access_other_company_members(self):
        """Un usuario de otra empresa no puede ver los colaboradores de una empresa ajena (404 seguro)."""
        self.client.force_authenticate(user=self.foreign_user)
        response = self.client.get(self.members_url_a)

        # 404 garantiza que no se filtre la existencia del ID a usuarios no autorizados
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_can_assign_new_member(self):
        """El administrador puede agregar un nuevo colaborador con rol SELLER."""
        self.client.force_authenticate(user=self.admin_company_a)
        payload = {
            "user_id": self.member_user.id,
            "role": UserRole.SELLER,
            "is_active": True
        }
        response = self.client.post(self.members_url_a, payload)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            CompanyMember.objects.filter(
                company=self.company_a,
                user=self.member_user,
                role=UserRole.SELLER,
                is_active=True
            ).exists()
        )

    def test_cannot_assign_duplicate_member_in_same_company(self):
        """No se puede registrar una membresía duplicada para el mismo usuario y empresa."""
        self.client.force_authenticate(user=self.admin_company_a)
        CompanyMember.objects.create(
            company=self.company_a,
            user=self.member_user,
            role=UserRole.SELLER,
            is_active=True
        )

        payload = {
            "user_id": self.member_user.id,
            "role": UserRole.SUPERVISOR,
            "is_active": True
        }
        response = self.client.post(self.members_url_a, payload)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_can_update_member_role(self):
        """El administrador puede actualizar el rol de un colaborador mediante PATCH."""
        self.client.force_authenticate(user=self.admin_company_a)
        membership = CompanyMember.objects.create(
            company=self.company_a,
            user=self.member_user,
            role=UserRole.SELLER,
            is_active=True
        )
        detail_url = reverse(
            'companies:company-manage-member',
            kwargs={'pk': self.company_a.pk, 'member_id': membership.pk}
        )

        response = self.client.patch(detail_url, {"role": UserRole.SUPERVISOR})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        membership.refresh_from_db()
        self.assertEqual(membership.role, UserRole.SUPERVISOR)

    def test_admin_can_revoke_member(self):
        """El borrado de un colaborador realiza una desactivación lógica (is_active=False)."""
        self.client.force_authenticate(user=self.admin_company_a)
        membership = CompanyMember.objects.create(
            company=self.company_a,
            user=self.member_user,
            role=UserRole.SELLER,
            is_active=True
        )
        detail_url = reverse(
            'companies:company-manage-member',
            kwargs={'pk': self.company_a.pk, 'member_id': membership.pk}
        )

        response = self.client.delete(detail_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        membership.refresh_from_db()
        self.assertFalse(membership.is_active)

    def test_admin_cannot_revoke_own_membership(self):
        """El administrador no puede revocar ni desactivar su propio acceso."""
        self.client.force_authenticate(user=self.admin_company_a)
        detail_url = reverse(
            'companies:company-manage-member',
            kwargs={'pk': self.company_a.pk, 'member_id': self.admin_membership.pk}
        )

        response = self.client.delete(detail_url)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.admin_membership.refresh_from_db()
        self.assertTrue(self.admin_membership.is_active)