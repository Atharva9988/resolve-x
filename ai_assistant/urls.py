from django.urls import path

from .views import (
    TicketClassificationView,
    TicketResponseSuggestionView,
    TicketSummaryView,
    KnowledgeAssistantView,
)

urlpatterns = [
    path(
        "tickets/<int:pk>/classify/",
        TicketClassificationView.as_view(),
        name="ai-ticket-classification",
    ),
    path(
        "tickets/<int:pk>/suggest-response/",
        TicketResponseSuggestionView.as_view(),
        name="ai-ticket-response-suggestion",
    ),
    path(
        "tickets/<int:pk>/summarize/",
        TicketSummaryView.as_view(),
        name="ai-ticket-summary",
    ),
    path(
        "knowledge/ask/",
        KnowledgeAssistantView.as_view(),
        name="ai-knowledge-assistant",
    ),
]