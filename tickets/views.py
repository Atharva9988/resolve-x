from rest_framework.views import APIView
from rest_framework.response import Response
from tickets.models import Ticket
from tickets.serializers import TicketSerializer
from rest_framework import status
from tickets.permissions import IsCustomer, IsAgent, IsManager, IsOrgAdmin

class TicketListView(APIView):
    permission_classes = [IsCustomer | IsAgent | IsManager | IsOrgAdmin]
    def get(self, request):
        if not request.user.organization:
            return Response([])
        tickets = Ticket.objects.filter(organization=request.user.organization)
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