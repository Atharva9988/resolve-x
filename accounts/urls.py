
from django.urls import path

from .views import (
    AgentListView,
    CurrentUserView,
    LogoutView,
)


urlpatterns = [
    path(
        'agents/',
        AgentListView.as_view(),
        name='agent-list',
    ),

    path(
        'auth/me/',
        CurrentUserView.as_view(),
        name='current-user',
    ),

    path(
        'auth/logout/',
        LogoutView.as_view(),
        name='logout',
    ),
]
