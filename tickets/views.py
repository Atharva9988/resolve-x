
import logging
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
from django.db import transaction
from .services import log_ticket_activity
from .models import (
    Ticket,
    TicketAttachment,
    TicketComment,
    TicketActivity,
)
from .serializers import (
    TicketSerializer,
    TicketAttachmentSerializer,
    TicketCommentSerializer,
    TicketActivitySerializer,
)
from .pagination import TicketPagination

from .permissions import (
    IsCustomer,
    IsAgent,
    IsManager,
    IsOrgAdmin,
    HasOrganization,
)


logger = logging.getLogger(__name__)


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

    if not attachment.cloudinary_public_id:
        logger.warning(
            "Attachment %s has no Cloudinary public ID.",
            attachment.pk,
        )
        raise NotFound("Attachment file is unavailable.")

    if attachment.cloudinary_delivery_type != 'authenticated':
        logger.error(
            "Attachment %s is not authenticated in Cloudinary.",
            attachment.pk,
        )
        raise NotFound("Attachment file is unavailable.")

    if attachment.cloudinary_resource_type not in {
        'image',
        'raw',
        'video',
    }:
        logger.error(
            "Attachment %s has an invalid Cloudinary resource type.",
            attachment.pk,
        )
        raise NotFound("Attachment file is unavailable.")

    configure_cloudinary()

    expires_at = int(
        (timezone.now() + timedelta(minutes=5)).timestamp()
    )

    download_url = cloudinary.utils.private_download_url(
        attachment.cloudinary_public_id,
        attachment.cloudinary_format,
        resource_type=attachment.cloudinary_resource_type,
        type='authenticated',
        expires_at=expires_at,
        attachment=True,
    )

    return download_url, expires_at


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
                self,
            )

        paginator = TicketPagination()

        page = paginator.paginate_queryset(
            tickets,
            request,
            view=self,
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

        with transaction.atomic():
            ticket = serializer.save(
                created_by=request.user,
                organization=request.user.organization,
            )

            log_ticket_activity(
                ticket=ticket,
                actor=request.user,
                action=TicketActivity.Action.CREATED,
            )

            if ticket.assigned_to_id:
                log_ticket_activity(
                    ticket=ticket,
                    actor=request.user,
                    action=TicketActivity.Action.ASSIGNED,
                    new_value=ticket.assigned_to_id,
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
        with transaction.atomic():
            ticket = get_object_or_404(
                get_user_tickets(request.user).select_for_update(),
                pk=pk,
            )

            old_status = ticket.status
            old_priority = ticket.priority
            old_assigned_to = ticket.assigned_to_id

            serializer = TicketSerializer(
                ticket,
                data=request.data,
                partial=True,
                context={"request": request},
            )

            serializer.is_valid(raise_exception=True)

            ticket = serializer.save()

            changes = [
                (
                    TicketActivity.Action.STATUS_CHANGED,
                    old_status,
                    ticket.status,
                ),
                (
                    TicketActivity.Action.PRIORITY_CHANGED,
                    old_priority,
                    ticket.priority,
                ),
                (
                    TicketActivity.Action.ASSIGNED,
                    old_assigned_to,
                    ticket.assigned_to_id,
                ),
            ]

            for action, old_value, new_value in changes:
                if old_value != new_value:
                    log_ticket_activity(
                        ticket=ticket,
                        actor=request.user,
                        action=action,
                        old_value=old_value,
                        new_value=new_value,
                    )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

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
                ticket.pk,
            )

            with transaction.atomic():
                attachment = TicketAttachment.objects.create(
                    ticket=ticket,
                    uploaded_by=request.user,
                    original_filename=uploaded_file.name,
                    cloudinary_public_id=cloudinary_result['public_id'],
                    cloudinary_asset_id=cloudinary_result.get('asset_id'),
                    cloudinary_resource_type=cloudinary_result['resource_type'],
                    cloudinary_delivery_type=cloudinary_result['type'],
                    cloudinary_format=cloudinary_result.get('format'),
                )

                log_ticket_activity(
                    ticket=ticket,
                    actor=request.user,
                    action=TicketActivity.Action.ATTACHMENT_ADDED,
                )

        except Exception:
            logger.exception(
                "Attachment upload failed for ticket %s.",
                ticket.pk,
            )

            if cloudinary_result and cloudinary_result.get('public_id'):
                with suppress(Exception):
                    configure_cloudinary()

                    cloudinary.uploader.destroy(
                        cloudinary_result['public_id'],
                        resource_type=cloudinary_result.get(
                            'resource_type',
                            'raw',
                        ),
                        type=cloudinary_result.get(
                            'type',
                            'authenticated',
                        ),
                        invalidate=True,
                    )

            return Response(
                {"error": "Attachment upload failed."},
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
            'Generate a temporary authenticated Cloudinary download URL '
            'after verifying the user can access the ticket and attachment.'
        ),
        responses={
            200: {
                'type': 'object',
                'properties': {
                    'download_url': {'type': 'string'},
                    'expires_at': {'type': 'integer'},
                },
            }
        },
    )
    def get(self, request, pk, attachment_pk):

        ticket = get_object_or_404(
            get_user_tickets(request.user),
            pk=pk,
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

        except NotFound:
            raise

        except Exception:
            logger.exception(
                "Could not generate download URL for attachment %s.",
                attachment.pk,
            )

            return Response(
                {"error": "Could not generate attachment download URL."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response({
            "download_url": download_url,
            "expires_at": expires_at,
        })

class TicketCommentListCreateView(APIView):
    permission_classes = [
        IsAuthenticated,
        HasOrganization,
        IsCustomer | IsAgent | IsManager | IsOrgAdmin,
    ]

    def get_ticket(self, request, pk):
        return get_object_or_404(
            get_user_tickets(request.user),
            pk=pk,
        )

    def get(self, request, pk):
        ticket = self.get_ticket(request, pk)

        comments = TicketComment.objects.filter(
            ticket=ticket
        ).select_related("author")

        if request.user.role == request.user.Role.CUSTOMER:
            comments = comments.filter(is_internal=False)

        serializer = TicketCommentSerializer(
            comments,
            many=True,
            context={"request": request},
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    def post(self, request, pk):
        ticket = self.get_ticket(request, pk)

        serializer = TicketCommentSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            comment = serializer.save(
                ticket=ticket,
                author=request.user,
            )

            action = (
                TicketActivity.Action.INTERNAL_NOTE_ADDED
                if comment.is_internal
                else TicketActivity.Action.COMMENT_ADDED
            )

            log_ticket_activity(
                ticket=ticket,
                actor=request.user,
                action=action,
            )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )
    
class TicketActivityListView(APIView):
    permission_classes = [
        IsAuthenticated,
        HasOrganization,
        IsCustomer | IsAgent | IsManager | IsOrgAdmin,
    ]

    @extend_schema(
        operation_id="ticket_activity_list",
        description="Retrieve ticket activity history.",
        responses=TicketActivitySerializer(many=True),
    )
    def get(self, request, pk):

        ticket = get_object_or_404(
            get_user_tickets(request.user),
            pk=pk,
        )

        activities = TicketActivity.objects.filter(
            ticket=ticket
        ).select_related("actor")

        if request.user.role == request.user.Role.CUSTOMER:
            activities = activities.exclude(
                action__in=[
                    TicketActivity.Action.INTERNAL_NOTE_ADDED,
                    TicketActivity.Action.ASSIGNED,
                ]
            )

        serializer = TicketActivitySerializer(
            activities,
            many=True,
            context={"request": request},
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )