import re
from django.db import models


def normalize_phone(phone_raw: str) -> str:
    digits = re.sub(r"\D+", "", phone_raw or "")
    # Keep last 10 digits if country prefix like +91 is included for reliable matching
    if len(digits) > 10:
        return digits[-10:]
    return digits


class Customer(models.Model):
    """Deduplicated customer record shared across inquiries, bookings, and payments."""

    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30)
    normalized_phone = models.CharField(max_length=20, db_index=True, blank=True)
    email = models.EmailField(db_index=True, blank=True)
    address = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    needs_merge_review = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        self.normalized_phone = normalize_phone(self.phone)
        if self.email:
            self.email = self.email.strip().lower()
        super().save(*args, **kwargs)

    @classmethod
    def find_or_create_for_contact(
        cls, full_name: str, phone: str, email: str = "", address: str = ""
    ):
        norm_phone = normalize_phone(phone)
        clean_email = (email or "").strip().lower()

        by_phone = (
            cls.objects.filter(normalized_phone=norm_phone).first()
            if norm_phone
            else None
        )
        by_email = (
            cls.objects.filter(email__iexact=clean_email).first()
            if clean_email
            else None
        )

        if by_phone and by_email and by_phone.id != by_email.id:
            # Uncertain match: phone matches one record and email matches another.
            by_phone.needs_merge_review = True
            by_phone.save(update_fields=["needs_merge_review", "updated_at"])
            by_email.needs_merge_review = True
            by_email.save(update_fields=["needs_merge_review", "updated_at"])
            return by_phone, False

        customer = by_phone or by_email
        if customer:
            updated = False
            if full_name and not customer.full_name:
                customer.full_name = full_name
                updated = True
            if clean_email and not customer.email:
                customer.email = clean_email
                updated = True
            if address and not customer.address:
                customer.address = address
                updated = True
            if updated:
                customer.save()
            return customer, False

        customer = cls.objects.create(
            full_name=full_name.strip(),
            phone=phone.strip(),
            email=clean_email,
            address=address.strip() if address else "",
        )
        return customer, True

    def __str__(self):
        return f"{self.full_name} ({self.phone})"
