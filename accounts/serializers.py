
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


class OrganizationMemberSerializer(serializers.ModelSerializer):
    """
    Serializer for displaying organization members.
    """

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'date_joined',
        ]
        read_only_fields = fields


class OrganizationMemberCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating new organization members.
    """

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    role = serializers.ChoiceField(
        choices=[
            User.Role.CUSTOMER,
            User.Role.AGENT,
            User.Role.MANAGER,
        ]
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'password',
            'role',
        ]
        read_only_fields = ['id']

    def create(self, validated_data):
        password = validated_data.pop('password')

        user = User(**validated_data)
        user.set_password(password)
        user.save()

        return user


class OrganizationMemberUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating organization member details.
    """

    role = serializers.ChoiceField(
        choices=[
            User.Role.CUSTOMER,
            User.Role.AGENT,
            User.Role.MANAGER,
        ],
        required=False
    )

    class Meta:
        model = User
        fields = [
            'email',
            'first_name',
            'last_name',
            'role',
        ]
