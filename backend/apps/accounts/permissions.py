from django.db.models import Q
from rest_framework.permissions import BasePermission

from apps.accounts.models import User


class IsSuperAdmin(BasePermission):
    """Allows access only to Super Admins."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_super_admin
        )


class IsAdminOrSuperAdmin(BasePermission):
    """Allows access to Admins and Super Admins."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (
                request.user.is_super_admin
                or request.user.role == User.Role.ADMIN
            )
        )


class IsStaffMember(BasePermission):
    """Allows access to any authenticated staff, admin, or super admin."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role
            in (User.Role.SUPER_ADMIN, User.Role.ADMIN, User.Role.STAFF)
        )


class CanRecordPayment(BasePermission):
    """Allows payment recording for Super Admin, Admin, or authorized Staff."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return bool(
            user.is_super_admin
            or user.role == User.Role.ADMIN
            or user.can_record_payments
        )


class CanManageContent(BasePermission):
    """Allows website content/gallery/amenities edits for Super Admin, Admin, or authorized Staff."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return bool(
            user.is_super_admin
            or user.role == User.Role.ADMIN
            or user.can_manage_content
        )


def filter_queryset_by_user_scope(
    queryset,
    user: User,
    business_field: str = "business_category_id",
    property_field: str = "property_id",
):
    """Restricts queryset to user's assigned businesses and properties unless Super Admin."""
    if not user or not user.is_authenticated:
        return queryset.none()
    if user.is_super_admin:
        return queryset

    assigned_biz_ids = list(user.assigned_businesses.values_list("id", flat=True))
    if not assigned_biz_ids:
        return queryset.none()

    if business_field:
        queryset = queryset.filter(**{f"{business_field}__in": assigned_biz_ids})

    assigned_prop_ids = list(user.assigned_properties.values_list("id", flat=True))
    if assigned_prop_ids and property_field:
        queryset = queryset.filter(**{f"{property_field}__in": assigned_prop_ids})

    return queryset
