from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from apps.accounts.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "role", "is_active", "can_record_payments")
    list_filter = ("role", "is_active")
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Role & Business Scope",
            {
                "fields": (
                    "role",
                    "phone",
                    "assigned_businesses",
                    "assigned_properties",
                    "can_record_payments",
                    "can_manage_inquiries",
                    "can_manage_content",
                )
            },
        ),
    )
