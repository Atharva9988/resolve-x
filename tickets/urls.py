from django.urls import path

from tickets.views import (
    TicketDetailView,
    TicketListView,
    TicketAttachmentListCreateView,
    TicketAttachmentDownloadView,
    TicketCommentListCreateView,
    TicketActivityListView,
)


urlpatterns = [
    path(
        'tickets/',
        TicketListView.as_view(),
        name='ticket-list'
    ),

    path(
        'tickets/<int:pk>/',
        TicketDetailView.as_view(),
        name='ticket-detail'
    ),

    path(
        'tickets/<int:pk>/attachments/',
        TicketAttachmentListCreateView.as_view(),
        name='ticket-attachments'
    ),

    path(
        'tickets/<int:pk>/attachments/<int:attachment_pk>/download/',
        TicketAttachmentDownloadView.as_view(),
        name='ticket-attachment-download'
    ),
    path(
    "tickets/<int:pk>/comments/",
    TicketCommentListCreateView.as_view(),
    name="ticket-comment-list-create",
    ),
    path(
    "tickets/<int:pk>/activities/",
    TicketActivityListView.as_view(),
    name="ticket-activity-list",
),
]