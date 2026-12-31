
from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework.test import APITestCase

from organizations.models import Organization
from tickets.models import Ticket


User = get_user_model()


class ResolveXSecurityTests(APITestCase):

    def setUp(self):
        # Organizations
        self.org_a = Organization.objects.create(
            name="Organization A"
        )

        self.org_b = Organization.objects.create(
            name="Organization B"
        )

        # Organization A users
        self.customer_a = self.create_user(
            "customer_a",
            User.Role.CUSTOMER,
            self.org_a,
        )

        self.customer_b = self.create_user(
            "customer_b",
            User.Role.CUSTOMER,
            self.org_a,
        )

        self.agent_a = self.create_user(
            "agent_a",
            User.Role.AGENT,
            self.org_a,
        )

        self.manager_a = self.create_user(
            "manager_a",
            User.Role.MANAGER,
            self.org_a,
        )

        self.admin_a = self.create_user(
            "admin_a",
            User.Role.ORG_ADMIN,
            self.org_a,
        )

        # Organization B users
        self.customer_other_org = self.create_user(
            "customer_other_org",
            User.Role.CUSTOMER,
            self.org_b,
        )

        self.agent_other_org = self.create_user(
            "agent_other_org",
            User.Role.AGENT,
            self.org_b,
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

    def test_customer_can_view_own_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.get(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_a.pk},
            )
        )

        self.assertEqual(response.status_code, 200)

    def test_customer_cannot_view_another_customers_ticket(self):
        self.authenticate(self.customer_a)

        response = self.client.get(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_b.pk},
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_customer_cannot_access_another_organization(self):
        self.authenticate(self.customer_a)

        response = self.client.get(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_other_org.pk},
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_agent_can_view_assigned_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.get(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_b.pk},
            )
        )

        self.assertEqual(response.status_code, 200)

    def test_agent_cannot_view_unassigned_ticket(self):
        self.authenticate(self.agent_a)

        response = self.client.get(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_a.pk},
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_agent_cannot_update_ticket_title(self):
        self.authenticate(self.agent_a)

        response = self.client.patch(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_b.pk},
            ),
            {"title": "Unauthorized title change"},
        )

        self.assertEqual(response.status_code, 400)

    def test_agent_can_update_assigned_ticket_status(self):
        self.authenticate(self.agent_a)

        response = self.client.patch(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_b.pk},
            ),
            {"status": Ticket.Status.IN_PROGRESS},
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_b.refresh_from_db()

        self.assertEqual(
            self.ticket_b.status,
            Ticket.Status.IN_PROGRESS,
        )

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

        self.assertEqual(
            response.data["organization"],
            self.org_a.pk,
        )

        self.assertEqual(
            response.data["created_by"],
            self.customer_a.pk,
        )

    def test_manager_cannot_assign_agent_from_another_organization(self):
        self.authenticate(self.manager_a)

        response = self.client.patch(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_a.pk},
            ),
            {
                "assigned_to": self.agent_other_org.pk,
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_manager_can_assign_agent_from_same_organization(self):
        self.authenticate(self.manager_a)

        response = self.client.patch(
            reverse(
                "ticket-detail",
                kwargs={"pk": self.ticket_a.pk},
            ),
            {
                "assigned_to": self.agent_a.pk,
            },
        )

        self.assertEqual(response.status_code, 200)

        self.ticket_a.refresh_from_db()

        self.assertEqual(
            self.ticket_a.assigned_to,
            self.agent_a,
        )

    def test_manager_can_view_organization_tickets(self):
        self.authenticate(self.manager_a)

        response = self.client.get(
            reverse("ticket-list")
        )

        self.assertEqual(response.status_code, 200)

        returned_ids = {
            item["id"] for item in response.data["results"]
        }

        self.assertIn(self.ticket_a.pk, returned_ids)
        self.assertIn(self.ticket_b.pk, returned_ids)
        self.assertNotIn(self.ticket_other_org.pk, returned_ids)

    def test_unauthenticated_user_cannot_access_tickets(self):
        response = self.client.get(
            reverse("ticket-list")
        )

        self.assertEqual(response.status_code, 401)
