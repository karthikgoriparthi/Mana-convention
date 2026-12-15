import builtins
import uuid
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Sum
from django.utils import timezone


class Booking(models.Model):
    """Confirmed or held booking for Convention Hall, Resort, or Rooms."""

    class Status(models.TextChoices):
        CONFIRMED = "CONFIRMED", "Confirmed"
        PARTIALLY_PAID = "PARTIALLY_PAID", "Partially Paid"
        FULLY_PAID = "FULLY_PAID", "Fully Paid"
        CANCELLED = "CANCELLED", "Cancelled"
        COMPLETED = "COMPLETED", "Completed"

    booking_code = models.CharField(max_length=32, unique=True, editable=False)
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    customer = models.ForeignKey(
        "customers.Customer",
        on_delete=models.PROTECT,
        related_name="bookings",
    )
    source_inquiry = models.OneToOneField(
        "inquiries.Inquiry",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="converted_booking",
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.CONFIRMED, db_index=True
    )
    is_temporary_hold = models.BooleanField(default=False, db_index=True)
    hold_expires_at = models.DateTimeField(null=True, blank=True)

    booking_date = models.DateField(auto_now_add=True)

    # Convention Hall event details
    event_type = models.CharField(max_length=120, blank=True)
    event_date = models.DateField(null=True, blank=True, db_index=True)
    event_start_time = models.TimeField(null=True, blank=True)
    event_end_time = models.TimeField(null=True, blank=True)

    # Resort / Rooms stay details (occupied [check_in_date, check_out_date))
    check_in_date = models.DateField(null=True, blank=True, db_index=True)
    check_out_date = models.DateField(null=True, blank=True, db_index=True)

    adults = models.PositiveIntegerField(default=1)
    children = models.PositiveIntegerField(default=0)
    expected_guests = models.PositiveIntegerField(default=1)
    rooms_count = models.PositiveIntegerField(default=1)

    total_amount = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    additional_requirements = models.TextField(blank=True)
    special_instructions = models.TextField(blank=True)
    created_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_bookings",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["business_category", "property", "status"]),
            models.Index(fields=["check_in_date", "check_out_date"]),
            models.Index(fields=["event_date", "event_start_time", "event_end_time"]),
        ]

    def clean(self):
        if self.total_amount < Decimal("0.00"):
            raise ValidationError("Total amount cannot be negative.")
        if self.check_in_date and self.check_out_date:
            if self.check_out_date <= self.check_in_date:
                raise ValidationError("Check-out date must be after check-in date.")
        if self.event_start_time and self.event_end_time:
            if self.event_end_time <= self.event_start_time:
                raise ValidationError("Event end time must be after start time.")

    def save(self, *args, **kwargs):
        if not self.booking_code:
            prefix_map = {
                "convention-hall": "CH",
                "resort": "RS",
                "rooms": "RM",
            }
            prefix = prefix_map.get(self.business_category.slug, "BK")
            year = timezone.now().year
            short = uuid.uuid4().hex[:6].upper()
            self.booking_code = f"BK-{prefix}-{year}-{short}"
        super().save(*args, **kwargs)

    @builtins.property
    def total_paid(self) -> Decimal:
        agg = self.payments.filter(status="SUCCESSFUL").aggregate(total=Sum("amount"))
        return agg["total"] or Decimal("0.00")

    @builtins.property
    def remaining_balance(self) -> Decimal:
        bal = self.total_amount - self.total_paid
        return bal if bal > Decimal("0.00") else Decimal("0.00")

    @builtins.property
    def payment_status_label(self) -> str:
        paid = self.total_paid
        if self.total_amount <= Decimal("0.00"):
            return "Paid" if paid > Decimal("0.00") else "Pending"
        if paid <= Decimal("0.00"):
            return "Unpaid"
        if paid < self.total_amount:
            return "Partially Paid"
        return "Fully Paid"

    def sync_payment_status(self):
        """Synchronize booking status based on successful payments unless cancelled/completed."""
        if self.status in (self.Status.CANCELLED, self.Status.COMPLETED):
            return
        paid = self.total_paid
        if paid <= Decimal("0.00"):
            new_status = self.Status.CONFIRMED
        elif self.total_amount > Decimal("0.00") and paid < self.total_amount:
            new_status = self.Status.PARTIALLY_PAID
        else:
            new_status = self.Status.FULLY_PAID
        if new_status != self.status:
            self.status = new_status
            self.save(update_fields=["status", "updated_at"])

    def __str__(self):
        return f"{self.booking_code} — {self.customer.full_name}"


class BookingResource(models.Model):
    """Specific hall, room category, individual room, or resort facility reserved by a booking."""

    booking = models.ForeignKey(
        Booking, on_delete=models.CASCADE, related_name="resources"
    )
    hall = models.ForeignKey(
        "businesses.Hall",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="booking_resources",
    )
    room_category = models.ForeignKey(
        "businesses.RoomCategory",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="booking_resources",
    )
    room = models.ForeignKey(
        "businesses.Room",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="booking_resources",
    )
    facility = models.ForeignKey(
        "properties.Facility",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="booking_resources",
    )
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    notes = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        target = self.hall or self.room or self.room_category or self.facility or "Resource"
        return f"{self.booking.booking_code} -> {target} (x{self.quantity})"


class AvailabilityBlock(models.Model):
    """Admin-managed maintenance blocks, closed dates, or temporary holds."""

    class BlockType(models.TextChoices):
        MAINTENANCE = "MAINTENANCE", "Maintenance"
        BLOCKED = "BLOCKED", "Blocked"
        TEMPORARY_HOLD = "TEMPORARY_HOLD", "Temporary Hold"

    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.CASCADE,
        related_name="availability_blocks",
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.CASCADE,
        related_name="availability_blocks",
    )
    hall = models.ForeignKey(
        "businesses.Hall",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="availability_blocks",
    )
    room_category = models.ForeignKey(
        "businesses.RoomCategory",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="availability_blocks",
    )
    room = models.ForeignKey(
        "businesses.Room",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="availability_blocks",
    )
    block_type = models.CharField(
        max_length=20, choices=BlockType.choices, default=BlockType.BLOCKED
    )
    start_date = models.DateField(db_index=True)
    end_date = models.DateField(db_index=True)
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    quantity_blocked = models.PositiveIntegerField(default=1)
    reason = models.CharField(max_length=255, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="availability_blocks",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["start_date"]

    def clean(self):
        if self.end_date < self.start_date:
            raise ValidationError("End date cannot be before start date.")
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValidationError("End time must be after start time.")

    def __str__(self):
        return f"{self.block_type} ({self.start_date} to {self.end_date}) — {self.business_category.name}"
