
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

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

from drf_spectacular.utils import extend_schema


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
        attachments = TicketAttachment.objects.filter(ticket=ticket)
        serializer = TicketAttachmentSerializer(
            attachments,
            many=True,
        )
        return Response(serializer.data)

    @extend_schema(
        operation_id='ticket_attachment_create',
        description='Upload an attachment to a ticket. Maximum file size: 10 MB.',
        request={
            'multipart/form-data': TicketAttachmentSerializer
        },
        responses={201: TicketAttachmentSerializer},
    )
    def post(self, request, pk):
        ticket = self.get_ticket(pk)
        uploaded_file = request.FILES.get('file')

        if not uploaded_file:
            return Response(
                {"error": "Please upload a file."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded_file.size > 10 * 1024 * 1024:
            return Response(
                {"error": "File size cannot exceed 10 MB."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = TicketAttachmentSerializer(
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(
            ticket=ticket,
            uploaded_by=request.user,
            original_filename=uploaded_file.name,
        )
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )
