from decimal import Decimal
from django.db import models


class BusinessCategory(models.Model):
    """Independent business lines: Convention Hall, Resort, and Rooms / Accommodation."""

    class SlugChoices(models.TextChoices):
        CONVENTION_HALL = "convention-hall", "Convention Hall"
        RESORT = "resort", "Resort"
        ROOMS = "rooms", "Rooms / Accommodation"

    slug = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=120)
    tagline = models.CharField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    hero_image = models.ImageField(upload_to="businesses/", blank=True, null=True)
    display_order = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Business Categories"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


class Hall(models.Model):
    """Convention Hall / Banquet / Event venue associated with a Property."""

    class PricingUnit(models.TextChoices):
        PER_EVENT = "PER_EVENT", "Per Event"
        PER_DAY = "PER_DAY", "Per Day"
        PER_HOUR = "PER_HOUR", "Per Hour"

    business_category = models.ForeignKey(
        BusinessCategory, on_delete=models.PROTECT, related_name="halls"
    )
    property = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, related_name="halls"
    )
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=160)
    description = models.TextField(blank=True)
    capacity = models.PositiveIntegerField(default=100)
    area_sqft = models.PositiveIntegerField(null=True, blank=True)
    event_types = models.JSONField(default=list, blank=True)
    base_price = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    pricing_unit = models.CharField(
        max_length=20, choices=PricingUnit.choices, default=PricingUnit.PER_EVENT
    )
    facilities_summary = models.TextField(blank=True)
    featured_image = models.ImageField(upload_to="halls/", blank=True, null=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["property", "slug"], name="unique_hall_slug_per_property"
            )
        ]
        ordering = ["property__name", "name"]

    def __str__(self):
        return f"{self.name} ({self.property.name})"


class RoomCategory(models.Model):
    """Room category for Rooms / Accommodation or Resort villas/cottages."""

    business_category = models.ForeignKey(
        BusinessCategory, on_delete=models.PROTECT, related_name="room_categories"
    )
    property = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, related_name="room_categories"
    )
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=160)
    description = models.TextField(blank=True)
    max_adults = models.PositiveIntegerField(default=2)
    max_children = models.PositiveIntegerField(default=1)
    base_price_per_night = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    total_rooms = models.PositiveIntegerField(default=1)
    bed_type = models.CharField(max_length=100, blank=True)
    room_size_sqft = models.PositiveIntegerField(null=True, blank=True)
    facilities_summary = models.TextField(blank=True)
    featured_image = models.ImageField(
        upload_to="room_categories/", blank=True, null=True
    )
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Room Categories"
        constraints = [
            models.UniqueConstraint(
                fields=["property", "business_category", "slug"],
                name="unique_room_category_slug_per_property_business",
            )
        ]
        ordering = ["property__name", "base_price_per_night"]

    def __str__(self):
        return f"{self.name} — {self.property.name}"


class Room(models.Model):
    """Individual physical room unit under a RoomCategory."""

    class Status(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        MAINTENANCE = "MAINTENANCE", "Maintenance"
        INACTIVE = "INACTIVE", "Inactive"

    room_category = models.ForeignKey(
        RoomCategory, on_delete=models.CASCADE, related_name="rooms"
    )
    property = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, related_name="rooms"
    )
    room_number = models.CharField(max_length=30)
    floor = models.CharField(max_length=30, blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.AVAILABLE, db_index=True
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["property", "room_number"],
                name="unique_room_number_per_property",
            )
        ]
        ordering = ["property__name", "room_number"]

    def __str__(self):
        return f"Room {self.room_number} ({self.room_category.name})"
