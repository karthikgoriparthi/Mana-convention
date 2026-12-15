import uuid
from django.db import models
from django.utils import timezone


class Inquiry(models.Model):
    """Customer booking inquiry before admin review & confirmation."""

    class Status(models.TextChoices):
        NEW = "NEW", "New"
        CONTACTED = "CONTACTED", "Contacted"
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        CONVERTED = "CONVERTED", "Converted to Booking"

    inquiry_code = models.CharField(max_length=32, unique=True, editable=False)
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.PROTECT,
        related_name="inquiries",
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.PROTECT,
        related_name="inquiries",
    )
    customer = models.ForeignKey(
        "customers.Customer",
        on_delete=models.PROTECT,
        related_name="inquiries",
    )
    hall = models.ForeignKey(
        "businesses.Hall",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inquiries",
    )
    room_category = models.ForeignKey(
        "businesses.RoomCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inquiries",
    )
    rooms = models.ManyToManyField(
        "businesses.Room",
        blank=True,
        related_name="inquiries",
    )
    customer_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30)
    email = models.EmailField(blank=True)

    # Convention Hall fields
    event_type = models.CharField(max_length=120, blank=True)
    event_date = models.DateField(null=True, blank=True, db_index=True)
    event_start_time = models.TimeField(null=True, blank=True)
    event_end_time = models.TimeField(null=True, blank=True)
    expected_guests = models.PositiveIntegerField(default=1)

    # Resort & Rooms fields
    check_in_date = models.DateField(null=True, blank=True, db_index=True)
    check_out_date = models.DateField(null=True, blank=True)
    adults = models.PositiveIntegerField(default=1)
    children = models.PositiveIntegerField(default=0)
    rooms_required = models.PositiveIntegerField(default=1)

    additional_requirements = models.TextField(blank=True)
    special_instructions = models.TextField(blank=True)

    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.NEW, db_index=True
    )
    admin_notes = models.TextField(blank=True)
    assigned_to = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_inquiries",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Inquiries"
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.inquiry_code:
            year = timezone.now().year
            short = uuid.uuid4().hex[:6].upper()
            self.inquiry_code = f"INQ-{year}-{short}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.inquiry_code} — {self.customer_name} ({self.business_category.name})"


class ContactMessage(models.Model):
    """General contact form submissions from the public Contact page."""

    name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=30, blank=True)
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="contact_messages",
    )
    subject = models.CharField(max_length=200, blank=True)
    message = models.TextField()
    is_resolved = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} — {self.subject or 'Contact Inquiry'}"
