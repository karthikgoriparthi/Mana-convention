from rest_framework.utils import html
from apps.businesses.models import BusinessCategory


def ensure_core_businesses():
    """Guarantees the three core BusinessCategory rows exist even before seed scripts run."""
    defaults = [
        (
            BusinessCategory.SlugChoices.CONVENTION_HALL,
            "Convention Hall",
            "Grand Venues for Weddings, Galas & Executive Summits",
            "Architecturally distinguished banquet and convention spaces equipped with modern acoustics, staging, and curated hospitality.",
            1,
        ),
        (
            BusinessCategory.SlugChoices.RESORT,
            "Resort",
            "Serene Luxury Retreats, Poolside Dining & Curated Recreation",
            "Escape into tranquil landscaped grounds featuring infinity swimming pools, signature dining, private event lawns, and luxury villas.",
            2,
        ),
        (
            BusinessCategory.SlugChoices.ROOMS,
            "Rooms / Accommodation",
            "Refined Suites & Business Accommodations Across Prime Locations",
            "Thoughtfully appointed rooms and suites crafted for restorative comfort and attentive concierge service.",
            3,
        ),
    ]
    for slug, name, tagline, desc, order in defaults:
        BusinessCategory.objects.get_or_create(
            slug=slug,
            defaults={
                "name": name,
                "tagline": tagline,
                "description": desc,
                "display_order": order,
                "is_active": True,
            },
        )


class MultipartBooleanDefaultMixin:
    """Prevents DRF MultiPartParser from defaulting omitted is_active to False on create."""

    def to_internal_value(self, data):
        if self.instance is None and html.is_html_input(data) and "is_active" not in data:
            if hasattr(data, "copy"):
                mutable = data.copy()
                mutable["is_active"] = "true"
                data = mutable
        return super().to_internal_value(data)
