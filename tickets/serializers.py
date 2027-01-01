from pathlib import Path
from zipfile import ZipFile, BadZipFile

from django.urls import reverse

from rest_framework import serializers

from .models import Ticket, TicketAttachment


class TicketSerializer(serializers.ModelSerializer):

    def get_request_user(self):
        if request := self.context.get('request'):
            return request.user

        raise serializers.ValidationError(
            "Request context is required."
        )

    def validate_assigned_to(self, value):
        if value is None:
            return value

        user = self.get_request_user()

        if user.role not in [
            user.Role.MANAGER,
            user.Role.ORG_ADMIN,
        ]:
            raise serializers.ValidationError(
                "Only managers and organization admins can assign tickets."
            )

        organization_id = (
            self.instance.organization_id
            if self.instance
            else user.organization_id
        )

        if value.organization_id != organization_id:
            raise serializers.ValidationError(
                "Agent must belong to the same organization."
            )

        if value.role != value.Role.AGENT:
            raise serializers.ValidationError(
                "Tickets can only be assigned to agents."
            )

        if not value.is_active:
            raise serializers.ValidationError(
                "Cannot assign tickets to inactive agents."
            )

        return value

    def validate_status(self, value):
        if not self.instance:
            if value != Ticket.Status.OPEN:
                raise serializers.ValidationError(
                    "New tickets must start with open status."
                )
            return value

        current_status = self.instance.status

        allowed_transitions = {
            Ticket.Status.OPEN: [
                Ticket.Status.IN_PROGRESS,
            ],
            Ticket.Status.IN_PROGRESS: [
                Ticket.Status.RESOLVED,
            ],
            Ticket.Status.RESOLVED: [
                Ticket.Status.IN_PROGRESS,
                Ticket.Status.CLOSED,
            ],
            Ticket.Status.CLOSED: [],
        }

        if value != current_status and value not in allowed_transitions.get(
            current_status, []
        ):
            raise serializers.ValidationError(
                f"Cannot change status from {current_status} to {value}."
            )

        return value

    def validate(self, attrs):
        user = self.get_request_user()

        protected_fields = {
            'id',
            'organization',
            'created_by',
            'created_at',
            'updated_at',
        }

        submitted_fields = set(self.initial_data.keys())

        if invalid_fields := submitted_fields.intersection(protected_fields):
            raise serializers.ValidationError({
                field: "This field cannot be modified directly."
                for field in invalid_fields
            })

        if user.role == user.Role.CUSTOMER:
            if 'assigned_to' in submitted_fields:
                raise serializers.ValidationError({
                    'assigned_to': "Customers cannot assign tickets."
                })

            if 'status' in submitted_fields:
                raise serializers.ValidationError({
                    'status': "New tickets must use the default open status."
                })

        if user.role == user.Role.AGENT and self.instance:
            allowed_fields = {'status'}

            if invalid_updates := submitted_fields - allowed_fields:
                raise serializers.ValidationError({
                    field: "Agents can only update ticket status."
                    for field in invalid_updates
                })

        return attrs

    class Meta:
        model = Ticket

        fields = (
            'id',
            'title',
            'description',
            'status',
            'priority',
            'organization',
            'created_by',
            'assigned_to',
            'created_at',
            'updated_at',
        )

        read_only_fields = (
            'id',
            'created_at',
            'created_by',
            'updated_at',
            'organization',
        )


class AttachmentFileField(serializers.FileField):

    def to_representation(self, value):
        attachment = self.parent.instance

        if not attachment:
            return None

        if not attachment.cloudinary_public_id and not value:
            return None

        url = reverse(
            'ticket-attachment-download',
            kwargs={
                'pk': attachment.ticket_id,
                'attachment_pk': attachment.pk,
            }
        )

        request = self.context.get('request')

        return request.build_absolute_uri(url) if request else url


class TicketAttachmentSerializer(serializers.ModelSerializer):

    ALLOWED_EXTENSIONS = {
        '.pdf',
        '.png',
        '.jpg',
        '.jpeg',
        '.txt',
        '.docx',
    }

    file = AttachmentFileField(
        required=False,
        allow_null=True
    )

    def validate_file(self, value):

        if value is None:
            return value

        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "File size cannot exceed 10 MB."
            )

        extension = Path(value.name).suffix.lower()

        if extension not in self.ALLOWED_EXTENSIONS:
            raise serializers.ValidationError(
                "Unsupported file extension."
            )

        value.seek(0)
        file_header = value.read(16)
        value.seek(0)

        if extension == '.pdf':
            if not file_header.startswith(b'%PDF-'):
                raise serializers.ValidationError("Invalid PDF file.")

        elif extension == '.png':
            if not file_header.startswith(b'\x89PNG\r\n\x1a\n'):
                raise serializers.ValidationError("Invalid PNG file.")

        elif extension in {'.jpg', '.jpeg'}:
            if not file_header.startswith(b'\xff\xd8\xff'):
                raise serializers.ValidationError("Invalid JPEG file.")

        elif extension == '.docx':
            try:
                value.seek(0)

                with ZipFile(value) as archive:
                    if 'word/document.xml' not in archive.namelist():
                        raise serializers.ValidationError(
                            "Invalid DOCX file."
                        )

            except (BadZipFile, OSError) as exc:
                raise serializers.ValidationError(
                    "Invalid DOCX file."
                ) from exc

            finally:
                value.seek(0)

        elif extension == '.txt':
            try:
                value.seek(0)
                content = value.read()

                if b'\x00' in content:
                    raise serializers.ValidationError(
                        "Invalid text file."
                    )

                content.decode('utf-8')

            except UnicodeDecodeError as exc:
                raise serializers.ValidationError(
                    "Text file must use UTF-8 encoding."
                ) from exc

            finally:
                value.seek(0)

        return value

    class Meta:
        model = TicketAttachment

        fields = (
            'id',
            'ticket',
            'file',
            'original_filename',
            'uploaded_by',
            'uploaded_at',
        )

        read_only_fields = (
            'id',
            'ticket',
            'original_filename',
            'uploaded_by',
            'uploaded_at',
        )