
from pathlib import Path
from zipfile import ZipFile, BadZipFile

from rest_framework import serializers

from tickets.models import Ticket, TicketAttachment


class TicketSerializer(serializers.ModelSerializer):

    def validate_assigned_to(self, value):

        if value is None:
            return value

        request = self.context.get('request')

        if not request:
            raise serializers.ValidationError(
                "Request context is required."
            )

        user = request.user

        # Use the ticket's organization during updates.
        # Use the logged-in user's organization during creation.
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
                "Ticket can only be assigned to an agent."
            )

        if not value.is_active:
            raise serializers.ValidationError(
                "Cannot assign ticket to an inactive agent."
            )

        return value

    def validate_status(self, value):

        if not self.instance:
            return value

        current_status = self.instance.status

        allowed_transitions = {
            'open': ['in_progress'],
            'in_progress': ['resolved'],
            'resolved': ['in_progress', 'closed'],
            'closed': [],
        }

        if value not in allowed_transitions.get(current_status, []):
            raise serializers.ValidationError(
                f"Cannot change status from {current_status} to {value}."
            )

        return value

    def validate(self, attrs):

        protected_fields = {
            'id',
            'organization',
            'created_by',
            'created_at',
            'updated_at',
        }

        submitted_fields = set(self.initial_data.keys())
        invalid_fields = submitted_fields.intersection(protected_fields)

        if invalid_fields:
            raise serializers.ValidationError({
                field: "This field cannot be modified directly."
                for field in invalid_fields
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


class TicketAttachmentSerializer(serializers.ModelSerializer):

    ALLOWED_EXTENSIONS = {
        '.pdf',
        '.png',
        '.jpg',
        '.jpeg',
        '.txt',
        '.docx',
    }

    def validate_file(self, value):

        # 1. Check file size
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "File size cannot exceed 10 MB."
            )

        # 2. Check extension
        extension = Path(value.name).suffix.lower()

        if extension not in self.ALLOWED_EXTENSIONS:
            raise serializers.ValidationError(
                "Unsupported file extension."
            )

        # 3. Read actual file content
        value.seek(0)
        file_header = value.read(16)
        value.seek(0)

        # 4. Validate file signature
        if extension == '.pdf':
            if not file_header.startswith(b'%PDF-'):
                raise serializers.ValidationError(
                    "Invalid PDF file."
                )

        elif extension == '.png':
            if not file_header.startswith(
                b'\x89PNG\r\n\x1a\n'
            ):
                raise serializers.ValidationError(
                    "Invalid PNG file."
                )

        elif extension in {'.jpg', '.jpeg'}:
            if not file_header.startswith(b'\xff\xd8\xff'):
                raise serializers.ValidationError(
                    "Invalid JPEG file."
                )

        elif extension == '.docx':
            try:
                value.seek(0)

                with ZipFile(value) as archive:
                    if 'word/document.xml' not in archive.namelist():
                        raise serializers.ValidationError(
                            "Invalid DOCX file."
                        )

            except (BadZipFile, OSError):
                raise serializers.ValidationError(
                    "Invalid DOCX file."
                )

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

            except UnicodeDecodeError:
                raise serializers.ValidationError(
                    "Text file must use UTF-8 encoding."
                )

            finally:
                value.seek(0)

        return value

    class Meta:
        model = TicketAttachment

        fields = '__all__'

        read_only_fields = (
            'id',
            'ticket',
            'original_filename',
            'uploaded_by',
            'uploaded_at',
        )
