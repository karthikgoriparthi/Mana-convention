from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Amenity(models.Model):
    """Configurable amenities showcased on Home, Resort, Hall, and Rooms pages."""

    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="amenities",
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="amenities",
    )
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    icon_name = models.CharField(max_length=60, default="Sparkles", blank=True)
    image = models.ImageField(upload_to="amenities/", blank=True, null=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Amenities"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


class Testimonial(models.Model):
    """Customer testimonials managed through the admin dashboard."""

    customer_name = models.CharField(max_length=150)
    designation_or_event = models.CharField(max_length=150, blank=True)
    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="testimonials",
    )
    rating = models.PositiveSmallIntegerField(
        default=5, validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    quote = models.TextField()
    is_published = models.BooleanField(default=True, db_index=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self):
        return f"{self.customer_name} ({self.rating}/5)"


class WebsiteContent(models.Model):
    """Admin-managed brand configuration, hero, about, and contact settings."""

    brand_name = models.CharField(max_length=150, default="MANA")
    brand_tagline = models.CharField(
        max_length=255,
        default="Timeless Elegance Across Celebrations, Retreats & Stays",
    )
    logo = models.ImageField(upload_to="site/", blank=True, null=True)
    currency_symbol = models.CharField(max_length=10, default="₹")
    currency_code = models.CharField(max_length=10, default="INR")

    hero_heading = models.CharField(
        max_length=200,
        default="Refined Hospitality for Every Grand Occasion & Escape",
    )
    hero_subheading = models.TextField(
        default="Discover our signature Convention Hall, serene luxury Resort, and thoughtfully appointed Rooms across premier locations."
    )
    hero_image = models.ImageField(upload_to="site/", blank=True, null=True)
    hero_cta_text = models.CharField(max_length=60, default="Book Your Experience")

    about_heading = models.CharField(
        max_length=200, default="A Legacy of Warmth, Craftsmanship & Distinction"
    )
    about_intro = models.TextField(
        default="We unite grand event spaces, tranquil resort living, and boutique accommodation under one standard of gracious service."
    )
    about_history = models.TextField(
        default="Founded with a commitment to elevating hospitality, our properties combine architectural poise with attentive personal care."
    )
    about_vision = models.TextField(
        default="To be the most trusted destination for milestone celebrations, rejuvenating getaways, and restful stays."
    )
    about_mission = models.TextField(
        default="Deliver seamless experiences through immaculate spaces, transparent service, and enduring hospitality."
    )
    why_choose_us = models.JSONField(default=list, blank=True)
    about_image = models.ImageField(upload_to="site/", blank=True, null=True)

    primary_phone = models.CharField(max_length=30, default="+91 98765 43210")
    primary_email = models.EmailField(default="concierge@yourbusiness.com")
    primary_address = models.TextField(
        default="100 Grand Heritage Boulevard, City Center"
    )
    google_maps_embed_url = models.URLField(max_length=600, blank=True)
    footer_text = models.TextField(
        default="Curated Convention Halls, Luxury Resort Escapes & Signature Rooms."
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Website Content"
        verbose_name_plural = "Website Content"

    def __str__(self):
        return self.brand_name
