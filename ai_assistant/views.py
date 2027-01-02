
import logging

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.exceptions import NotFound
from .rag_service import ask_knowledge_base
from tickets.models import Ticket
from tickets.views import get_user_tickets
from .services import generate_ticket_response
from .services import classify_ticket
from .services import summarize_ticket

logger = logging.getLogger(__name__)


class TicketClassificationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            ticket = get_user_tickets(request.user).get(pk=pk)
        except Ticket.DoesNotExist:
            raise NotFound("Ticket not found.")

        try:
            result = classify_ticket(
                title=ticket.title,
                description=ticket.description,
            )

            return Response(result, status=status.HTTP_200_OK)

        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        except Exception:
            logger.exception("AI ticket classification failed.")

            return Response(
                {"error": "AI classification is temporarily unavailable."},
                status=status.HTTP_502_BAD_GATEWAY,
            )


class TicketResponseSuggestionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            ticket = get_user_tickets(request.user).get(pk=pk)
        except Ticket.DoesNotExist:
            raise NotFound("Ticket not found.")

        try:
            result = generate_ticket_response(
                title=ticket.title,
                description=ticket.description,
                status=ticket.status,
                priority=ticket.priority,
            )

            return Response(result, status=status.HTTP_200_OK)

        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        except Exception:
            logger.exception("AI response suggestion failed.")

            return Response(
                {"error": "AI response generation is temporarily unavailable."},
                status=status.HTTP_502_BAD_GATEWAY,
            )



class TicketSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            ticket = get_user_tickets(request.user).get(pk=pk)
        except Ticket.DoesNotExist:
            raise NotFound("Ticket not found.")

        try:
            result = summarize_ticket(
                title=ticket.title,
                description=ticket.description,
                status=ticket.status,
                priority=ticket.priority,
            )

            return Response(result, status=status.HTTP_200_OK)

        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        except Exception:
            logger.exception("AI ticket summarization failed.")

            return Response(
                {"error": "AI summarization is temporarily unavailable."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

class KnowledgeAssistantView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        question = request.data.get("question")

        if not isinstance(question, str) or not question.strip():
            return Response(
                {"error": "A valid question is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(question) > 2000:
            return Response(
                {"error": "Question cannot exceed 2000 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        organization_id = request.user.organization_id

        if not organization_id:
            return Response(
                {"error": "You are not associated with an organization."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            result = ask_knowledge_base(
                question=question.strip(),
                organization_id=organization_id,
            )

            return Response(result, status=status.HTTP_200_OK)

        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        except Exception:
            logger.exception("Knowledge assistant failed.")

            return Response(
                {"error": "Knowledge assistant is temporarily unavailable."},
                status=status.HTTP_502_BAD_GATEWAY,
            )