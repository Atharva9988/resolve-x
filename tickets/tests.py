
from django.contrib.auth import get_user_model
from django.urls import reverse
from datetime import timedelta

from rest_framework_simplejwt.tokens import AccessToken
from rest_framework.test import APITestCase

from organizations.models import Organization
from tickets.models import Ticket


User = get_user_model()


class ResolveXSecurityTests(APITestCase):

    def setUp(self):
        # Organizations
        self.org_a = Organization.objects.create(name="Organization A")
        self.org_b = Organization.objects.create(name="Organization B")

        # Organization A users
        self.customer_a = self.create_user(
            "customer_a", User.Role.CUSTOMER, self.org_a
        )
        self.customer_b = self.create_user(
            "customer_b", User.Role.CUSTOMER, self.org_a
        )
        self.agent_a = self.create_user(
            "agent_a", User.Role.AGENT, self.org_a
        )
        self.manager_a = self.create_user(
            "manager_a", User.Role.MANAGER, self.org_a
        )
        self.admin_a = self.create_user(
            "admin_a", User.Role.ORG_ADMIN, self.org_a
        )

        # Organization B users
        self.customer_other_org = self.create_user(
            "customer_other_org", User.Role.CUSTOMER, self.org_b
        )
        self.agent_other_org = self.create_user(
            "agent_other_org", User.Role.AGENT, self.org_b
        )

        # Tickets
        self.ticket_a = Ticket.objects.create(
            title="Customer A Ticket",
            description="Test ticket A",
            organization=self.org_a,
            created_by=self.customer_a,
        )

        self.ticket_b = Ticket.objects.create(
            title="Customer B Ticket",
            description="Test ticket B",
            organization=self.org_a,
            created_by=self.customer_b,
            assigned_to=self.agent_a,
        )

        self.ticket_other_org = Ticket.objects.create(
            title="Other Organization Ticket",
            description="Private ticket",
            organization=self.org_b,
            created_by=self.customer_other_org,
        )

    def create_user(self, username, role, organization):
        return User.objects.create_user(
            username=username,
            password="TestPassword123!",
            role=role,
            organization=organization,
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def detail_url(self, ticket):
        return reverse(
            "ticket-detail",
            kwargs={"pk": ticket.pk},
        )

    # --------------------------------------------------
    # CUSTOMER PERMISSIONS
    # --------------------------------------------------

    def test_customer_can_view_own_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.get(self.detail_url(self.ticket_a))

        self.assertEqual(response.status_code, 200)

    def test_customer_cannot_view_another_customers_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.get(self.detail_url(self.ticket_b))

        self.assertEqual(response.status_code, 404)

    def test_customer_cannot_access_another_organization(self):
        self.authenticate(self.customer_a)

        response = self.client.get(
            self.detail_url(self.ticket_other_org)
        )

        self.assertEqual(response.status_code, 404)

    def test_customer_list_contains_only_own_tickets(self):
        self.authenticate(self.customer_a)

        response = self.client.get(reverse("ticket-list"))

        self.assertEqual(response.status_code, 200)

        returned_ids = {
            item["id"] for item in response.data["results"]
        }

        self.assertIn(self.ticket_a.pk, returned_ids)
        self.assertNotIn(self.ticket_b.pk, returned_ids)
        self.assertNotIn(self.ticket_other_org.pk, returned_ids)

    def test_customer_can_create_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.post(
            reverse("ticket-list"),
            {
                "title": "New customer ticket",
                "description": "Valid ticket",
            },
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["organization"], self.org_a.pk)
        self.assertEqual(response.data["created_by"], self.customer_a.pk)

    def test_customer_cannot_assign_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.post(
            reverse("ticket-list"),
            {
                "title": "New ticket",
                "description": "Customer ticket",
                "assigned_to": self.agent_a.pk,
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_customer_cannot_create_closed_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.post(
            reverse("ticket-list"),
            {
                "title": "Invalid ticket",
                "description": "Should start open",
                "status": Ticket.Status.CLOSED,
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_customer_cannot_update_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"title": "Unauthorized update"},
        )

        self.assertEqual(response.status_code, 403)

    # --------------------------------------------------
    # AGENT PERMISSIONS
    # --------------------------------------------------

    def test_agent_can_view_assigned_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.get(self.detail_url(self.ticket_b))

        self.assertEqual(response.status_code, 200)

    def test_agent_cannot_view_unassigned_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.get(self.detail_url(self.ticket_a))

        self.assertEqual(response.status_code, 404)

    def test_agent_cannot_view_another_organization_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.get(
            self.detail_url(self.ticket_other_org)
        )

        self.assertEqual(response.status_code, 404)

    def test_agent_list_contains_only_assigned_tickets(self):
        self.authenticate(self.agent_a)

        response = self.client.get(reverse("ticket-list"))

        self.assertEqual(response.status_code, 200)

        returned_ids = {
            item["id"] for item in response.data["results"]
        }

        self.assertIn(self.ticket_b.pk, returned_ids)
        self.assertNotIn(self.ticket_a.pk, returned_ids)
        self.assertNotIn(self.ticket_other_org.pk, returned_ids)

    def test_agent_cannot_create_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.post(
            reverse("ticket-list"),
            {
                "title": "Agent-created ticket",
                "description": "Should not be allowed",
            },
        )

        self.assertEqual(response.status_code, 403)

    def test_agent_cannot_update_ticket_title(self):
        self.authenticate(self.agent_a)

        response = self.client.patch(
            self.detail_url(self.ticket_b),
            {"title": "Unauthorized title change"},
        )

        self.assertEqual(response.status_code, 400)

    def test_agent_cannot_assign_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.patch(
            self.detail_url(self.ticket_b),
            {"assigned_to": self.agent_a.pk},
        )

        self.assertEqual(response.status_code, 400)

    def test_agent_can_update_assigned_ticket_status(self):
        self.authenticate(self.agent_a)

        response = self.client.patch(
            self.detail_url(self.ticket_b),
            {"status": Ticket.Status.IN_PROGRESS},
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_b.refresh_from_db()

        self.assertEqual(
            self.ticket_b.status,
            Ticket.Status.IN_PROGRESS,
        )

    # --------------------------------------------------
    # MANAGER PERMISSIONS
    # --------------------------------------------------

    def test_manager_can_view_organization_tickets(self):
        self.authenticate(self.manager_a)

        response = self.client.get(reverse("ticket-list"))

        self.assertEqual(response.status_code, 200)

        returned_ids = {
            item["id"] for item in response.data["results"]
        }

        self.assertIn(self.ticket_a.pk, returned_ids)
        self.assertIn(self.ticket_b.pk, returned_ids)
        self.assertNotIn(self.ticket_other_org.pk, returned_ids)

    def test_manager_can_update_ticket_title(self):
        self.authenticate(self.manager_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"title": "Updated by manager"},
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_a.refresh_from_db()

        self.assertEqual(
            self.ticket_a.title,
            "Updated by manager",
        )

    def test_manager_can_assign_agent_from_same_organization(self):
        self.authenticate(self.manager_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"assigned_to": self.agent_a.pk},
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_a.refresh_from_db()

        self.assertEqual(self.ticket_a.assigned_to, self.agent_a)

    def test_manager_cannot_assign_agent_from_another_organization(self):
        self.authenticate(self.manager_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"assigned_to": self.agent_other_org.pk},
        )

        self.assertEqual(response.status_code, 400)

    def test_manager_cannot_access_another_organization_ticket(self):
        self.authenticate(self.manager_a)

        response = self.client.get(
            self.detail_url(self.ticket_other_org)
        )

        self.assertEqual(response.status_code, 404)

    # --------------------------------------------------
    # ORGANIZATION ADMIN PERMISSIONS
    # --------------------------------------------------

    def test_admin_can_view_organization_tickets(self):
        self.authenticate(self.admin_a)

        response = self.client.get(reverse("ticket-list"))

        self.assertEqual(response.status_code, 200)

        returned_ids = {
            item["id"] for item in response.data["results"]
        }

        self.assertIn(self.ticket_a.pk, returned_ids)
        self.assertIn(self.ticket_b.pk, returned_ids)
        self.assertNotIn(self.ticket_other_org.pk, returned_ids)

    def test_admin_can_assign_agent_from_same_organization(self):
        self.authenticate(self.admin_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"assigned_to": self.agent_a.pk},
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_a.refresh_from_db()

        self.assertEqual(self.ticket_a.assigned_to, self.agent_a)

    def test_admin_cannot_assign_agent_from_another_organization(self):
        self.authenticate(self.admin_a)

        response = self.client.patch(
            self.detail_url(self.ticket_a),
            {"assigned_to": self.agent_other_org.pk},
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_cannot_access_another_organization_ticket(self):
        self.authenticate(self.admin_a)

        response = self.client.get(
            self.detail_url(self.ticket_other_org)
        )

        self.assertEqual(response.status_code, 404)

    def test_admin_can_create_ticket(self):
        self.authenticate(self.admin_a)

        response = self.client.post(
            reverse("ticket-list"),
            {
                "title": "Admin-created ticket",
                "description": "Created by organization admin",
            },
        )

        self.assertEqual(response.status_code, 201)

        self.assertEqual(response.data["organization"], self.org_a.pk)
        self.assertEqual(response.data["created_by"], self.admin_a.pk)

    # --------------------------------------------------
    # AUTHENTICATION
    # --------------------------------------------------

    def test_unauthenticated_user_cannot_access_tickets(self):
        response = self.client.get(reverse("ticket-list"))

        self.assertEqual(response.status_code, 401)


class ResolveXJWTAuthenticationTests(APITestCase):

    def setUp(self):
        self.organization = Organization.objects.create(
            name="JWT Test Organization"
        )

        self.user = User.objects.create_user(
            username="jwt_test_user",
            email="jwt@example.com",
            password="StrongTestPassword123!",
            role=User.Role.CUSTOMER,
            organization=self.organization,
        )

        self.login_url = reverse("token_obtain_pair")
        self.refresh_url = reverse("token_refresh")
        self.ticket_list_url = reverse("ticket-list")

        self.credentials = {
            "username": "jwt_test_user",
            "password": "StrongTestPassword123!",
        }

    def test_login_with_valid_credentials(self):
        response = self.client.post(
            self.login_url,
            self.credentials,
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_with_invalid_password(self):
        response = self.client.post(
            self.login_url,
            {
                "username": "jwt_test_user",
                "password": "WrongPassword123!",
            },
        )

        self.assertEqual(response.status_code, 401)

    def test_login_with_nonexistent_username(self):
        response = self.client.post(
            self.login_url,
            {
                "username": "unknown_user",
                "password": "StrongTestPassword123!",
            },
        )

        self.assertEqual(response.status_code, 401)

    def test_access_token_can_access_protected_endpoint(self):
        login_response = self.client.post(
            self.login_url,
            self.credentials,
        )

        access_token = login_response.data["access"]

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {access_token}"
        )

        response = self.client.get(self.ticket_list_url)

        self.assertEqual(response.status_code, 200)

    def test_invalid_access_token_is_rejected(self):
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer invalid.token.value"
        )

        response = self.client.get(self.ticket_list_url)

        self.assertEqual(response.status_code, 401)

    def test_expired_access_token_is_rejected(self):
        expired_token = AccessToken.for_user(self.user)

        expired_token.set_exp(
            lifetime=timedelta(seconds=-1)
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {str(expired_token)}"
        )

        response = self.client.get(self.ticket_list_url)

        self.assertEqual(response.status_code, 401)

    def test_refresh_token_returns_new_access_token(self):
        login_response = self.client.post(
            self.login_url,
            self.credentials,
        )

        refresh_token = login_response.data["refresh"]

        response = self.client.post(
            self.refresh_url,
            {"refresh": refresh_token},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_refresh_token_rotation_returns_new_refresh_token(self):
        login_response = self.client.post(
            self.login_url,
            self.credentials,
        )

        old_refresh_token = login_response.data["refresh"]

        response = self.client.post(
            self.refresh_url,
            {"refresh": old_refresh_token},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("refresh", response.data)

        new_refresh_token = response.data["refresh"]

        self.assertNotEqual(
            old_refresh_token,
            new_refresh_token,
        )

    def test_old_refresh_token_is_blacklisted_after_rotation(self):
        login_response = self.client.post(
            self.login_url,
            self.credentials,
        )

        old_refresh_token = login_response.data["refresh"]

        first_refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": old_refresh_token},
        )

        self.assertEqual(first_refresh_response.status_code, 200)

        # Attempt to reuse the old refresh token.
        second_refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": old_refresh_token},
        )

        self.assertEqual(second_refresh_response.status_code, 401)

    def test_new_refresh_token_works_after_rotation(self):
        login_response = self.client.post(
            self.login_url,
            self.credentials,
        )

        old_refresh_token = login_response.data["refresh"]

        refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": old_refresh_token},
        )

        new_refresh_token = refresh_response.data["refresh"]

        second_refresh_response = self.client.post(
            self.refresh_url,
            {"refresh": new_refresh_token},
        )

        self.assertEqual(second_refresh_response.status_code, 200)
        self.assertIn("access", second_refresh_response.data)
