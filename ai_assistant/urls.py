from django.urls import path
from .views import TicketClassificationView
from .views import (
    TicketClassificationView,
    TicketResponseSuggestionView,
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
]