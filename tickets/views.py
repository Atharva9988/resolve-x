import uuid
from contextlib import suppress
from pathlib import Path
from datetime import timedelta

import cloudinary
import cloudinary.uploader
import cloudinary.utils

from django.conf import settings
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from drf_spectacular.utils import extend_schema

from .models import Ticket, TicketAttachment
from .serializers import TicketSerializer, TicketAttachmentSerializer
from .pagination import TicketPagination

from .permissions import (
    IsCustomer,
    IsAgent,
    IsManager,
    IsOrgAdmin,
    HasOrganization,
)


def get_user_tickets(user):

    if not user.organization_id:
        raise NotFound(
            "User is not associated with any organization."
        )

    tickets = Ticket.objects.filter(
        organization_id=user.organization_id
    )

    if user.role == user.Role.CUSTOMER:
        return tickets.filter(created_by=user)

    if user.role == user.Role.AGENT:
        return tickets.filter(assigned_to=user)

    if user.role in [
        user.Role.MANAGER,
        user.Role.ORG_ADMIN,
    ]:
        return tickets

    raise PermissionDenied(
        "You do not have permission to access tickets."
    )


def configure_cloudinary():

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_STORAGE['CLOUD_NAME'],
        api_key=settings.CLOUDINARY_STORAGE['API_KEY'],
        api_secret=settings.CLOUDINARY_STORAGE['API_SECRET'],
        secure=True,
    )


def upload_private_attachment(uploaded_file, ticket_id):

    configure_cloudinary()

    extension = Path(uploaded_file.name).suffix.lower()

    public_id = (
        f"ticket_{ticket_id}_{uuid.uuid4().hex}{extension}"
    )

    uploaded_file.seek(0)

    return cloudinary.uploader.upload(
        uploaded_file,
        resource_type='raw',
        type='authenticated',
        folder='resolvex/ticket_attachments',
        public_id=public_id,
        overwrite=False,
        use_filename=False,
        unique_filename=False,
        filename_override=uploaded_file.name,
    )


def generate_attachment_download_url(attachment):

    if attachment.cloudinary_public_id:

        configure_cloudinary()

        expires_at = int(
            (timezone.now() + timedelta(minutes=5)).timestamp()
        )

        download_url = cloudinary.utils.private_download_url(
            attachment.cloudinary_public_id,
            attachment.cloudinary_format,
            resource_type=attachment.cloudinary_resource_type,
            type=attachment.cloudinary_delivery_type,
            expires_at=expires_at,
            attachment=True,
        )

        return download_url, expires_at

    # Legacy attachments are handled separately.
    # Their original Cloudinary assets may still be publicly accessible.
    if attachment.file:
        return attachment.file.url, None

    raise NotFound("Attachment file is unavailable.")


class TicketListView(APIView):

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = [
        'status',
        'priority',
        'assigned_to',
    ]

    search_fields = [
        'title',
        'description',
    ]

    ordering_fields = [
        'created_at',
        'updated_at',
        'priority',
    ]

    ordering = ['-created_at']

    def get_permissions(self):

        if self.request.method == 'GET':
            return [
                IsAuthenticated(),
                HasOrganization(),
                (IsCustomer | IsAgent | IsManager | IsOrgAdmin)(),
            ]

        if self.request.method == 'POST':
            return [
                IsAuthenticated(),
                HasOrganization(),
                (IsCustomer | IsManager | IsOrgAdmin)(),
            ]

        return [IsAuthenticated()]

    @extend_schema(
        operation_id='ticket_list',
        description='Retrieve tickets visible to the authenticated user.',
        responses=TicketSerializer(many=True),
    )
    def get(self, request):

        tickets = get_user_tickets(request.user)

        for backend in self.filter_backends:
            tickets = backend().filter_queryset(
                request,
                tickets,
                self
            )

        paginator = TicketPagination()

        page = paginator.paginate_queryset(
            tickets,
            request,
            view=self
        )

        serializer = TicketSerializer(
            page,
            many=True,
            context={'request': request},
        )

        return paginator.get_paginated_response(serializer.data)

    @extend_schema(
        operation_id='ticket_create',
        description='Create a support ticket.',
        request=TicketSerializer,
        responses={201: TicketSerializer},
    )
    def post(self, request):

        serializer = TicketSerializer(
            data=request.data,
            context={'request': request},
        )

        serializer.is_valid(raise_exception=True)

        serializer.save(
            created_by=request.user,
            organization=request.user.organization,
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


class TicketDetailView(APIView):

    def get_permissions(self):

        if self.request.method == 'GET':
            return [
                IsAuthenticated(),
                HasOrganization(),
                (IsCustomer | IsAgent | IsManager | IsOrgAdmin)(),
            ]

        if self.request.method == 'PATCH':
            return [
                IsAuthenticated(),
                HasOrganization(),
                (IsAgent | IsManager | IsOrgAdmin)(),
            ]

        return [IsAuthenticated()]

    def get_object(self, pk):

        tickets = get_user_tickets(self.request.user)

        return get_object_or_404(tickets, pk=pk)

    @extend_schema(
        operation_id='ticket_retrieve',
        description='Retrieve ticket details.',
        responses=TicketSerializer,
    )
    def get(self, request, pk):

        ticket = self.get_object(pk)

        serializer = TicketSerializer(
            ticket,
            context={'request': request},
        )

        return Response(serializer.data)

    @extend_schema(
        operation_id='ticket_update',
        description='Update a ticket.',
        request=TicketSerializer,
        responses=TicketSerializer,
    )
    def patch(self, request, pk):

        ticket = self.get_object(pk)

        serializer = TicketSerializer(
            ticket,
            data=request.data,
            partial=True,
            context={'request': request},
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)


class TicketAttachmentListCreateView(APIView):

    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):

        if self.request.method in ['GET', 'POST']:
            return [
                IsAuthenticated(),
                HasOrganization(),
                (IsCustomer | IsAgent | IsManager | IsOrgAdmin)(),
            ]

        return [IsAuthenticated()]

    def get_ticket(self, pk):

        tickets = get_user_tickets(self.request.user)

        return get_object_or_404(tickets, pk=pk)

    @extend_schema(
        operation_id='ticket_attachment_list',
        description='Retrieve ticket attachments.',
        responses=TicketAttachmentSerializer(many=True),
    )
    def get(self, request, pk):

        ticket = self.get_ticket(pk)

        attachments = TicketAttachment.objects.filter(
            ticket=ticket
        )

        serializer = TicketAttachmentSerializer(
            attachments,
            many=True,
            context={'request': request},
        )

        return Response(serializer.data)

    @extend_schema(
        operation_id='ticket_attachment_create',
        description=(
            'Upload a private authenticated Cloudinary attachment. '
            'Maximum file size: 10 MB.'
        ),
        request={
            'multipart/form-data': TicketAttachmentSerializer
        },
        responses={201: TicketAttachmentSerializer},
    )
    def post(self, request, pk):

        ticket = self.get_ticket(pk)

        serializer = TicketAttachmentSerializer(
            data=request.data,
            context={'request': request},
        )

        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data.get('file')

        if not uploaded_file:
            return Response(
                {"error": "Please upload a file."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cloudinary_result = None

        try:
            cloudinary_result = upload_private_attachment(
                uploaded_file,
                ticket.pk
            )

            attachment = TicketAttachment.objects.create(
                ticket=ticket,
                uploaded_by=request.user,
                original_filename=uploaded_file.name,
                cloudinary_public_id=cloudinary_result['public_id'],
                cloudinary_asset_id=cloudinary_result.get('asset_id'),
                cloudinary_resource_type='raw',
                cloudinary_delivery_type='authenticated',
                cloudinary_format=cloudinary_result.get('format'),
            )

        except Exception as exc:

            # Avoid leaving an uploaded Cloudinary asset orphaned
            # if the database operation fails.
            if cloudinary_result and cloudinary_result.get('public_id'):
                with suppress(Exception):
                    configure_cloudinary()

                    cloudinary.uploader.destroy(
                        cloudinary_result['public_id'],
                        resource_type='raw',
                        type='authenticated',
                        invalidate=True,
                    )

            return Response(
                {
                    "error": "Attachment upload failed.",
                    "detail": str(exc) if settings.DEBUG else None,
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )

        response_serializer = TicketAttachmentSerializer(
            attachment,
            context={'request': request},
        )

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED,
        )


class TicketAttachmentDownloadView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='ticket_attachment_download',
        description=(
            'Generate a temporary download URL after verifying '
            'the authenticated user can access the ticket.'
        ),
        responses={
            200: {
                'type': 'object',
                'properties': {
                    'download_url': {'type': 'string'},
                    'expires_at': {
                        'type': 'integer',
                        'nullable': True,
                    },
                },
            }
        },
    )
    def get(self, request, pk, attachment_pk):

        ticket = get_object_or_404(
            get_user_tickets(request.user),
            pk=pk
        )

        attachment = get_object_or_404(
            TicketAttachment,
            pk=attachment_pk,
            ticket=ticket,
        )

        try:
            download_url, expires_at = (
                generate_attachment_download_url(attachment)
            )

        except Exception:
            return Response(
                {"error": "Could not generate attachment download URL."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response({
            "download_url": download_url,
            "expires_at": expires_at,
        })