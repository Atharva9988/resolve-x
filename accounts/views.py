
from django.conf import settings
from rest_framework import serializers
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, BasePermission
from rest_framework.views import APIView
from rest_framework.response import Response

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings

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

class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
class LogoutView(APIView):

    permission_classes = [IsAuthenticated]
    @extend_schema(
        request=LogoutSerializer,
        responses={
            200: LogoutSerializer,
            400: LogoutSerializer,
        },
    )

    def post(self, request):

        refresh_token = request.data.get('refresh')

        if not refresh_token:
            return Response(
                {'detail': 'Refresh token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            token = RefreshToken(refresh_token)

            token_user_id = token.get(api_settings.USER_ID_CLAIM)

            if str(token_user_id) != str(request.user.pk):
                return Response(
                    {'detail': 'Invalid refresh token.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            token.blacklist()

            return Response(
                {'detail': 'Successfully logged out.'},
                status=status.HTTP_200_OK,
            )

        except TokenError:
            return Response(
                {'detail': 'Invalid or expired refresh token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
