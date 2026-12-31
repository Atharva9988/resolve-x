
from django.urls import path

from .views import AgentListView, CurrentUserView


urlpatterns = [
    path('agents/', AgentListView.as_view(), name='agent-list'),
    path('auth/me/', CurrentUserView.as_view(), name='current-user'),
]
