from .models import TicketActivity


def log_ticket_activity(
    ticket,
    actor,
    action,
    old_value="",
    new_value="",
):
    return TicketActivity.objects.create(
        ticket=ticket,
        actor=actor,
        action=action,
        old_value=str(old_value) if old_value is not None else "",
        new_value=str(new_value) if new_value is not None else "",
    )