
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, BasePermission

from .models import User
from .serializers import AgentSerializer, UserProfileSerializer


class CanViewAgentDirectory(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in [
                User.Role.AGENT,
                User.Role.MANAGER,
                User.Role.ORG_ADMIN,
            ]
        )


class AgentListView(generics.ListAPIView):

    serializer_class = AgentSerializer

    permission_classes = [
        IsAuthenticated,
        CanViewAgentDirectory,
    ]

    def get_queryset(self):

        user = self.request.user

        if not user.organization_id:
            return User.objects.none()

        return User.objects.filter(
            organization_id=user.organization_id,
            role__in=[
                User.Role.ORG_ADMIN,
                User.Role.MANAGER,
                User.Role.AGENT,
            ],
            is_active=True,
        ).order_by('id')


class CurrentUserView(generics.RetrieveAPIView):

    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user
