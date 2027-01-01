
from rest_framework import serializers, generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings

from drf_spectacular.utils import extend_schema

from .models import User
from .serializers import (
    AgentSerializer,
    UserProfileSerializer,
    OrganizationMemberSerializer,
    OrganizationMemberCreateSerializer,
    OrganizationMemberUpdateSerializer,
)
from .permissions import (
    CanViewAgentDirectory,
    IsOrganizationAdmin,
)


# --------------------------------------------------
# AGENT DIRECTORY
# --------------------------------------------------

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


# --------------------------------------------------
# CURRENT USER PROFILE
# --------------------------------------------------

class CurrentUserView(generics.RetrieveAPIView):

    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


# --------------------------------------------------
# ORGANIZATION MEMBER MANAGEMENT
# --------------------------------------------------

class OrganizationMemberListCreateView(generics.ListCreateAPIView):

    permission_classes = [
        IsAuthenticated,
        IsOrganizationAdmin,
    ]

    def get_queryset(self):

        return User.objects.filter(
            organization_id=self.request.user.organization_id
        ).order_by('id')

    def get_serializer_class(self):

        if self.request.method == 'POST':
            return OrganizationMemberCreateSerializer

        return OrganizationMemberSerializer

    def perform_create(self, serializer):

        serializer.save(
            organization=self.request.user.organization
        )


class OrganizationMemberUpdateView(generics.UpdateAPIView):

    permission_classes = [
        IsAuthenticated,
        IsOrganizationAdmin,
    ]

    serializer_class = OrganizationMemberUpdateSerializer
    http_method_names = ['patch', 'head', 'options']

    def get_queryset(self):

        return User.objects.filter(
            organization_id=self.request.user.organization_id
        ).exclude(
            role=User.Role.ORG_ADMIN
        )

    def get_object(self):

        member = super().get_object()

        if member.pk == self.request.user.pk:
            raise PermissionDenied(
                "You cannot modify your own account through this endpoint."
            )

        return member


class MemberStatusSerializer(serializers.Serializer):

    is_active = serializers.BooleanField()


class OrganizationMemberStatusView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsOrganizationAdmin,
    ]

    @extend_schema(
        request=MemberStatusSerializer,
        responses={
            200: MemberStatusSerializer,
            400: MemberStatusSerializer,
        },
    )
    def patch(self, request, pk):

        try:
            member = User.objects.get(
                pk=pk,
                organization_id=request.user.organization_id,
            )
        except User.DoesNotExist:
            return Response(
                {'detail': 'Member not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if member.pk == request.user.pk:
            return Response(
                {'detail': 'You cannot change your own account status.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if member.role == User.Role.ORG_ADMIN:
            return Response(
                {'detail': 'You cannot change another organization admin status.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = MemberStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        member.is_active = serializer.validated_data['is_active']
        member.save(update_fields=['is_active'])

        return Response(
            {
                'detail': 'Member status updated successfully.',
                'id': member.id,
                'username': member.username,
                'is_active': member.is_active,
            },
            status=status.HTTP_200_OK,
        )


# --------------------------------------------------
# LOGOUT
# --------------------------------------------------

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
