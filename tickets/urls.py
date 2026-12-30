from django.urls import path
from tickets.views import TicketDetailView, TicketListView, TicketAttachmentListCreateView

urlpatterns = [
    path('tickets/', TicketListView.as_view(), name='ticket-list'),
    path('tickets/<int:pk>/', TicketDetailView.as_view(), name='ticket-detail'),
    path(
    'tickets/<int:pk>/attachments/',TicketAttachmentListCreateView.as_view(),name='ticket-attachments'),
    ]