from django.db import models


class Property(models.Model):
    """Physical location/property that can operate one or more business categories."""

    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=160, unique=True)
    address = models.TextField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=100, default="India")
    phone = models.CharField(max_length=30)
    email = models.EmailField()
    google_maps_embed_url = models.URLField(max_length=600, blank=True)
    google_maps_link = models.URLField(max_length=600, blank=True)
    description = models.TextField(blank=True)
    featured_image = models.ImageField(upload_to="properties/", blank=True, null=True)
    businesses = models.ManyToManyField(
        "businesses.BusinessCategory",
        through="PropertyBusiness",
        related_name="properties",
    )
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Properties"
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.city})"


class PropertyBusiness(models.Model):
    """Associates a BusinessCategory with a Property without duplicating business records."""

    property = models.ForeignKey(
        Property, on_delete=models.CASCADE, related_name="property_businesses"
    )
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.CASCADE,
        related_name="property_businesses",
    )
    custom_description = models.TextField(blank=True)
    pricing_summary = models.CharField(max_length=255, blank=True)
    contact_phone = models.CharField(max_length=30, blank=True)
    contact_email = models.EmailField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["property", "business_category"],
                name="unique_property_business",
            )
        ]
        ordering = ["property__name", "business_category__display_order"]

    def __str__(self):
        return f"{self.property.name} — {self.business_category.name}"


class Facility(models.Model):
    """Property/business facilities (e.g., Pool, Restaurant, Parking, Stage, Spa)."""

    class CategoryTag(models.TextChoices):
        GENERAL = "GENERAL", "General"
        POOL = "POOL", "Swimming Pool"
        RESTAURANT = "RESTAURANT", "Restaurant & Dining"
        EVENT_SPACE = "EVENT_SPACE", "Event Space"
        ACTIVITY = "ACTIVITY", "Activity & Recreation"
        HALL = "HALL", "Convention Hall Facility"
        ROOM = "ROOM", "Room Facility"

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="facilities",
        null=True,
        blank=True,
    )
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.CASCADE,
        related_name="facilities",
        null=True,
        blank=True,
    )
    name = models.CharField(max_length=120)
    category_tag = models.CharField(
        max_length=20, choices=CategoryTag.choices, default=CategoryTag.GENERAL
    )
    description = models.TextField(blank=True)
    icon_name = models.CharField(max_length=60, default="Sparkles", blank=True)
    image = models.ImageField(upload_to="facilities/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Facilities"
        ordering = ["name"]

    def __str__(self):
        return self.name
