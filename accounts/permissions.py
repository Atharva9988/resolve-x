
from rest_framework.permissions import BasePermission

from .models import User


class CanViewAgentDirectory(BasePermission):
    """
    Allows agents, managers and organization admins
    to view their organization's agent directory.
    """

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in [
                User.Role.AGENT,
                User.Role.MANAGER,
                User.Role.ORG_ADMIN,
            ]
        )


class IsOrganizationAdmin(BasePermission):
    """
    Allows only organization administrators
    to manage members of their organization.
    """

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == User.Role.ORG_ADMIN
            and request.user.organization_id is not None
        )
