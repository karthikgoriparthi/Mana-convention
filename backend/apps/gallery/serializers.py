from rest_framework import serializers

from apps.gallery.models import GalleryImage


class GalleryImageSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = GalleryImage
        fields = [
            "id",
            "business_category",
            "business_name",
            "business_slug",
            "property",
            "property_name",
            "hall",
            "room_category",
            "title",
            "caption",
            "image",
            "display_order",
            "is_featured",
            "created_at",
            "updated_at",
        ]
