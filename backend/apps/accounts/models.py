from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom staff/admin user with role-based and business/property-scoped access."""

    class Role(models.TextChoices):
        SUPER_ADMIN = "SUPER_ADMIN", "Super Admin"
        ADMIN = "ADMIN", "Admin"
        STAFF = "STAFF", "Staff"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STAFF,
        db_index=True,
    )
    phone = models.CharField(max_length=25, blank=True)
    assigned_businesses = models.ManyToManyField(
        "businesses.BusinessCategory",
        blank=True,
        related_name="assigned_users",
    )
    assigned_properties = models.ManyToManyField(
        "properties.Property",
        blank=True,
        related_name="assigned_users",
    )
    can_record_payments = models.BooleanField(default=False)
    can_manage_inquiries = models.BooleanField(default=True)
    can_manage_content = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["username"]

    @property
    def is_super_admin(self):
        return self.role == self.Role.SUPER_ADMIN or self.is_superuser

    def has_business_access(self, business_id):
        if self.is_super_admin:
            return True
        if business_id is None:
            return False
        return self.assigned_businesses.filter(id=business_id).exists()

    def has_property_access(self, property_id):
        if self.is_super_admin:
            return True
        if property_id is None:
            return False
        assigned_props = self.assigned_properties.all()
        if not assigned_props.exists():
            # If no explicit property restriction is set for an admin/staff, allow properties of their businesses.
            return True
        return assigned_props.filter(id=property_id).exists()

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.role})"
