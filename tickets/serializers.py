from rest_framework import serializers
from tickets.models import Ticket, TicketAttachment

class TicketSerializer(serializers.ModelSerializer):
    def validate_assigned_to(self, value):
        if value:
            user = self.context['request'].user
            if value.organization != user.organization:
                raise serializers.ValidationError("Agent must belong to the same organization.")
            if value.role != value.Role.AGENT:
                raise serializers.ValidationError("Assigned user must be an agent.")
            if not value.is_active:
                raise serializers.ValidationError("Assigned agent must be active.")
        return value
    
    def validate_status(self, value):
        if not self.instance:
            return value

        current_status = self.instance.status

        allowed_transitions = {
            'open': ['in_progress'],
            'in_progress': ['resolved'],
            'resolved': ['in_progress', 'closed'],
            'closed': []
        }

        if value not in allowed_transitions[current_status]:
            raise serializers.ValidationError(
                f"Cannot change status from {current_status} to {value}."
            )

        return value


    class Meta:
        model = Ticket
        fields = ('id','title','description','status','priority','organization','created_by','assigned_to','created_at','updated_at',)
        read_only_fields = ('id', 'created_at', 'created_by', 'updated_at', 'organization')

class TicketAttachmentSerializer(serializers.ModelSerializer):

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