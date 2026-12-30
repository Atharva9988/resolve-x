
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from tickets.models import Ticket, TicketAttachment
from tickets.serializers import TicketSerializer, TicketAttachmentSerializer
from tickets.pagination import TicketPagination
from .permissions import IsCustomer, IsAgent, IsManager, IsOrgAdmin

from drf_spectacular.utils import extend_schema


class TicketListView(APIView):

    queryset = Ticket.objects.none()

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter
    ]

    filterset_fields = ['status', 'priority', 'assigned_to']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'updated_at', 'priority']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsCustomer | IsAgent | IsManager | IsOrgAdmin)()]

        elif self.request.method == 'POST':
            return [(IsCustomer | IsManager | IsOrgAdmin)()]

        return [IsAuthenticated()]

    @extend_schema(
        operation_id='ticket_list',
        description='Retrieve tickets belonging to the authenticated user organization.',
        responses=TicketSerializer(many=True),
    )
    def get(self, request):

        if not request.user.organization:
            return Response([])

        tickets = Ticket.objects.filter(
            organization=request.user.organization
        )

        if request.user.role == request.user.Role.CUSTOMER:
            tickets = tickets.filter(created_by=request.user)

        elif request.user.role == request.user.Role.AGENT:
            tickets = tickets.filter(assigned_to=request.user)

        # Apply filtering, searching and ordering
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

        serializer = TicketSerializer(page, many=True)

        return paginator.get_paginated_response(serializer.data)

    @extend_schema(
        operation_id='ticket_create',
        description='Create a new support ticket.',
        request=TicketSerializer,
        responses={201: TicketSerializer},
    )
    def post(self, request):

        if not request.user.organization:
            return Response(
                {"error": "User is not associated with any organization"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = TicketSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save(
                created_by=request.user,
                organization=request.user.organization
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TicketDetailView(APIView):

    def get_permissions(self):
        if self.request.method == 'GET':
            return [
                (IsCustomer | IsAgent | IsManager | IsOrgAdmin)()
            ]

        elif self.request.method == 'PATCH':
            return [
                (IsAgent | IsManager | IsOrgAdmin)()
            ]

        return [IsAuthenticated()]

    def get_object(self, pk):

        request = self.request

        if not request.user.organization:
            raise NotFound(
                "User is not associated with any organization."
            )

        tickets = Ticket.objects.filter(
            organization=request.user.organization
        )

        if request.user.role == request.user.Role.CUSTOMER:
            tickets = tickets.filter(
                created_by=request.user
            )

        elif request.user.role == request.user.Role.AGENT:
            tickets = tickets.filter(
                assigned_to=request.user
            )

        return get_object_or_404(tickets, pk=pk)

    @extend_schema(
        operation_id='ticket_retrieve',
        description='Retrieve details of a specific ticket.',
        responses=TicketSerializer,
    )
    def get(self, request, pk):

        ticket = self.get_object(pk)

        serializer = TicketSerializer(ticket)

        return Response(serializer.data)

    @extend_schema(
        operation_id='ticket_update',
        description='Update an existing ticket.',
        request=TicketSerializer,
        responses=TicketSerializer,
    )
    def patch(self, request, pk):

        ticket = self.get_object(pk)

        if (
            request.user.role == request.user.Role.AGENT
            and 'assigned_to' in request.data
        ):
            return Response(
                {"error": "Agents cannot assign tickets."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = TicketSerializer(
            ticket,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TicketAttachmentListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get_ticket(self, pk):

        user = self.request.user

        if not user.organization:
            raise NotFound(
                "User is not associated with any organization."
            )

        tickets = Ticket.objects.filter(
            organization=user.organization
        )

        if user.role == user.Role.CUSTOMER:
            tickets = tickets.filter(created_by=user)

        elif user.role == user.Role.AGENT:
            tickets = tickets.filter(assigned_to=user)

        return get_object_or_404(tickets, pk=pk)

    @extend_schema(
        operation_id='ticket_attachment_list',
        description='Retrieve attachments associated with a ticket.',
        responses=TicketAttachmentSerializer(many=True),
    )
    def get(self, request, pk):

        ticket = self.get_ticket(pk)

        attachments = TicketAttachment.objects.filter(
            ticket=ticket
        )

        serializer = TicketAttachmentSerializer(
            attachments,
            many=True
        )

        return Response(serializer.data)

    @extend_schema(
        operation_id='ticket_attachment_create',
        description='Upload an attachment to a ticket. Maximum file size: 10 MB.',
        request=TicketAttachmentSerializer,
        responses={201: TicketAttachmentSerializer},
    )
    def post(self, request, pk):

        ticket = self.get_ticket(pk)

        uploaded_file = request.FILES.get('file')

        if not uploaded_file:
            return Response(
                {"error": "Please upload a file."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if uploaded_file.size > 10 * 1024 * 1024:
            return Response(
                {"error": "File size cannot exceed 10 MB."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = TicketAttachmentSerializer(
            data=request.data
        )

        if serializer.is_valid():
            serializer.save(
                ticket=ticket,
                uploaded_by=request.user,
                original_filename=uploaded_file.name
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
