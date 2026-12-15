from rest_framework import serializers

from apps.content.models import Amenity, Testimonial, WebsiteContent


class AmenitySerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = Amenity
        fields = [
            "id",
            "business_category",
            "business_name",
            "business_slug",
            "property",
            "property_name",
            "name",
            "description",
            "icon_name",
            "image",
            "display_order",
            "is_active",
            "created_at",
            "updated_at",
        ]


class TestimonialSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )

    class Meta:
        model = Testimonial
        fields = [
            "id",
            "customer_name",
            "designation_or_event",
            "business_category",
            "business_name",
            "rating",
            "quote",
            "is_published",
            "display_order",
            "created_at",
            "updated_at",
        ]


class WebsiteContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebsiteContent
        fields = [
            "id",
            "brand_name",
            "brand_tagline",
            "logo",
            "currency_symbol",
            "currency_code",
            "hero_heading",
            "hero_subheading",
            "hero_image",
            "hero_cta_text",
            "about_heading",
            "about_intro",
            "about_history",
            "about_vision",
            "about_mission",
            "why_choose_us",
            "about_image",
            "primary_phone",
            "primary_email",
            "primary_address",
            "google_maps_embed_url",
            "footer_text",
            "updated_at",
        ]
