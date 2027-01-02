from django.db import models
from django.conf import settings


class Ticket(models.Model):

    class Status(models.TextChoices):
        OPEN = 'open', 'Open'
        IN_PROGRESS = 'in_progress', 'In Progress'
        RESOLVED = 'resolved', 'Resolved'
        CLOSED = 'closed', 'Closed'

    class Priority(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        URGENT = 'urgent', 'Urgent'

    title = models.CharField(max_length=255)
    description = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN
    )

    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM
    )

    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='tickets'
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='created_tickets'
    )

    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tickets'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class TicketAttachment(models.Model):

    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name='attachments'
    )

    # Retained for compatibility with existing attachments.
    # New uploads will use Cloudinary's authenticated upload API.
    file = models.FileField(
        upload_to='ticket_attachments/',
        blank=True,
        null=True
    )

    original_filename = models.CharField(max_length=255)

    # Cloudinary metadata
    cloudinary_public_id = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        db_index=True
    )

    cloudinary_asset_id = models.CharField(
        max_length=255,
        blank=True,
        null=True
    )

    cloudinary_resource_type = models.CharField(
        max_length=20,
        default='raw'
    )

    cloudinary_delivery_type = models.CharField(
        max_length=20,
        default='authenticated'
    )

    cloudinary_format = models.CharField(
        max_length=20,
        blank=True,
        null=True
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='uploaded_attachments'
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.original_filename


class TicketComment(models.Model):
    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name="comments",
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="ticket_comments",
    )

    message = models.TextField()

    is_internal = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"Comment {self.pk} on Ticket {self.ticket_id}"
    
class TicketActivity(models.Model):

    class Action(models.TextChoices):
        CREATED = "created", "Ticket Created"
        STATUS_CHANGED = "status_changed", "Status Changed"
        PRIORITY_CHANGED = "priority_changed", "Priority Changed"
        ASSIGNED = "assigned", "Agent Assigned"
        COMMENT_ADDED = "comment_added", "Comment Added"
        INTERNAL_NOTE_ADDED = "internal_note_added", "Internal Note Added"
        ATTACHMENT_ADDED = "attachment_added", "Attachment Added"

    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name="activities",
    )

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="ticket_activities",
    )

    action = models.CharField(
        max_length=30,
        choices=Action.choices,
    )

    old_value = models.TextField(blank=True, default="")

    new_value = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.action} on Ticket {self.ticket_id}"