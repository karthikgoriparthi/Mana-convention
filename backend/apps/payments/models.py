import uuid
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Sum
from django.utils import timezone


class Payment(models.Model):
    """Business-isolated payment ledger linked to a specific Booking."""

    class Method(models.TextChoices):
        CASH = "CASH", "Cash"
        UPI = "UPI", "UPI"
        BANK_TRANSFER = "BANK_TRANSFER", "Bank Transfer"
        CARD = "CARD", "Debit/Credit Card"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESSFUL = "SUCCESSFUL", "Successful"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"

    payment_code = models.CharField(max_length=32, unique=True, editable=False)
    booking = models.ForeignKey(
        "bookings.Booking", on_delete=models.PROTECT, related_name="payments"
    )
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.PROTECT,
        related_name="payments",
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_date = models.DateField(default=timezone.localdate, db_index=True)
    payment_method = models.CharField(
        max_length=20, choices=Method.choices, default=Method.CASH
    )
    transaction_reference = models.CharField(max_length=120, blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.SUCCESSFUL, db_index=True
    )
    is_overpayment_override = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_payments",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-payment_date", "-created_at"]
        indexes = [
            models.Index(fields=["business_category", "status", "payment_date"]),
        ]

    def clean(self):
        if self.amount is None or self.amount <= Decimal("0.00"):
            raise ValidationError("Payment amount must be greater than zero.")

        if self.booking_id:
            if not self.business_category_id:
                self.business_category = self.booking.business_category
            elif self.business_category_id != self.booking.business_category_id:
                raise ValidationError(
                    "Payment business category must match the booking's business category."
                )

            if self.status == self.Status.SUCCESSFUL and not self.is_overpayment_override:
                existing_paid = (
                    Payment.objects.filter(
                        booking_id=self.booking_id, status=self.Status.SUCCESSFUL
                    )
                    .exclude(pk=self.pk)
                    .aggregate(total=Sum("amount"))["total"]
                    or Decimal("0.00")
                )
                if existing_paid + self.amount > self.booking.total_amount:
                    raise ValidationError(
                        "Total successful payments cannot exceed the booking total amount without authorized override."
                    )

    def save(self, *args, **kwargs):
        if self.booking_id and not self.business_category_id:
            self.business_category = self.booking.business_category
        self.full_clean()
        if not self.payment_code:
            year = timezone.now().year
            short = uuid.uuid4().hex[:6].upper()
            self.payment_code = f"PAY-{year}-{short}"
        super().save(*args, **kwargs)
        self.booking.sync_payment_status()

    def __str__(self):
        return f"{self.payment_code} ({self.business_category.name}: {self.amount})"
