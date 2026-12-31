
from django.urls import path
from .views import AgentListView

urlpatterns = [
    path('agents/', AgentListView.as_view(), name='agent-list'),
]
