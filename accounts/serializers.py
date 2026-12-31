
from rest_framework import serializers

from .models import User


class AgentSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'email',
            'role',
            'organization',
        ]

        read_only_fields = fields


class UserProfileSerializer(serializers.ModelSerializer):

    organization_id = serializers.IntegerField(
        read_only=True,
        allow_null=True
    )

    organization_name = serializers.CharField(
        source='organization.name',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'organization_id',
            'organization_name',
        ]

        read_only_fields = fields
