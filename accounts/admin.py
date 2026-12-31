
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from accounts.models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    fieldsets = UserAdmin.fieldsets + (
        (
            'ResolveX Information',
            {
                'fields': ('role', 'organization')
            },
        ),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (
            'ResolveX Information',
            {
                'fields': ('role', 'organization')
            },
        ),
    )

    list_display = (
        'username',
        'email',
        'role',
        'organization',
        'is_active',
        'is_staff',
        'is_superuser',
    )

    list_filter = (
        'role',
        'organization',
        'is_active',
        'is_staff',
    )

    search_fields = (
        'username',
        'email',
    )

    ordering = ('username',)

    def get_readonly_fields(self, request, obj=None):

        if not request.user.is_superuser:
            return (
                'role',
                'organization',
                'is_staff',
                'is_superuser',
                'groups',
                'user_permissions',
            )

        return super().get_readonly_fields(request, obj)
