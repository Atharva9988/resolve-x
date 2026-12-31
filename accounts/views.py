
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import User
from .serializers import AgentSerializer


class AgentListView(generics.ListAPIView):
    serializer_class = AgentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return User.objects.filter(
            organization_id=self.request.user.organization_id,
            role__in=[
                User.Role.ORG_ADMIN,
                User.Role.MANAGER,
                User.Role.AGENT,
            ]
        ).order_by('id')
