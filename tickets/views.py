from rest_framework.views import APIView
from rest_framework.response import Response
from tickets.models import Ticket
from tickets.serializers import TicketSerializer
from rest_framework import status
from .permissions import IsCustomer, IsAgent, IsManager, IsOrgAdmin
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import NotFound
from django.shortcuts import get_object_or_404

class TicketListView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [(IsCustomer | IsAgent | IsManager | IsOrgAdmin)()]
        elif self.request.method == 'POST':
            return [(IsCustomer | IsManager | IsOrgAdmin)()]
        else:
            return [IsAuthenticated()]
    def get(self, request):
        if not request.user.organization:
            return Response([])
        tickets = Ticket.objects.filter(organization=request.user.organization)
        if request.user.role == request.user.Role.CUSTOMER:
            tickets = tickets.filter(created_by=request.user)
        elif request.user.role == request.user.Role.AGENT:
            tickets = tickets.filter(assigned_to=request.user)
        serializer = TicketSerializer(tickets, many=True)
        return Response(serializer.data)

    def post(self, request):
        if not request.user.organization:
            return Response(
        {"error": "User is not associated with any organization"},
        status=status.HTTP_400_BAD_REQUEST)
        serializer = TicketSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(created_by=request.user, organization=request.user.organization)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TicketDetailView(APIView):

    def get_object(self, pk):
        request = self.request

        if not request.user.organization:
            raise NotFound("User is not associated with any organization.")

        tickets = Ticket.objects.filter(
            organization=request.user.organization
        )

        if request.user.role == request.user.Role.CUSTOMER:
            tickets = tickets.filter(created_by=request.user)

        elif request.user.role == request.user.Role.AGENT:
            tickets = tickets.filter(assigned_to=request.user)

        return get_object_or_404(tickets, pk=pk)
