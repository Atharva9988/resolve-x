
from django.urls import path

from .views import (
    AgentListView,
    CurrentUserView,
    LogoutView,
    OrganizationMemberListCreateView,
    OrganizationMemberUpdateView,
    OrganizationMemberStatusView,
)


urlpatterns = [

    # Agent Directory
    path(
        'agents/',
        AgentListView.as_view(),
        name='agent-list',
    ),

    # Current User
    path(
        'auth/me/',
        CurrentUserView.as_view(),
        name='current-user',
    ),

    # Logout
    path(
        'auth/logout/',
        LogoutView.as_view(),
        name='logout',
    ),

    # Organization Member Management
    path(
        'members/',
        OrganizationMemberListCreateView.as_view(),
        name='organization-member-list-create',
    ),

    path(
        'members/<int:pk>/',
        OrganizationMemberUpdateView.as_view(),
        name='organization-member-update',
    ),

    path(
        'members/<int:pk>/status/',
        OrganizationMemberStatusView.as_view(),
        name='organization-member-status',
    ),

]
