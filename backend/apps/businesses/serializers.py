from rest_framework import serializers

from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.businesses.utils import MultipartBooleanDefaultMixin


class BusinessCategorySerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    class Meta:
        model = BusinessCategory
        fields = [
            "id",
            "slug",
            "name",
            "tagline",
            "description",
            "hero_image",
            "display_order",
            "is_active",
        ]


class HallSerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)
    property_city = serializers.CharField(source="property.city", read_only=True)
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )

    class Meta:
        model = Hall
        fields = [
            "id",
            "business_category",
            "business_name",
            "property",
            "property_name",
            "property_city",
            "name",
            "slug",
            "description",
            "capacity",
            "area_sqft",
            "event_types",
            "base_price",
            "pricing_unit",
            "facilities_summary",
            "featured_image",
            "is_active",
            "created_at",
            "updated_at",
        ]


class RoomSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="room_category.name", read_only=True)
    business_slug = serializers.CharField(
        source="room_category.business_category.slug", read_only=True
    )
    base_price_per_night = serializers.DecimalField(
        source="room_category.base_price_per_night",
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = Room
        fields = [
            "id",
            "room_category",
            "category_name",
            "business_slug",
            "base_price_per_night",
            "property",
            "property_name",
            "room_number",
            "floor",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]


class RoomCategorySerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)
    property_city = serializers.CharField(source="property.city", read_only=True)
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    active_rooms_count = serializers.SerializerMethodField()

    class Meta:
        model = RoomCategory
        fields = [
            "id",
            "business_category",
            "business_slug",
            "business_name",
            "property",
            "property_name",
            "property_city",
            "name",
            "slug",
            "description",
            "max_adults",
            "max_children",
            "base_price_per_night",
            "total_rooms",
            "active_rooms_count",
            "bed_type",
            "room_size_sqft",
            "facilities_summary",
            "featured_image",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def get_active_rooms_count(self, obj):
        individual = obj.rooms.filter(status=Room.Status.AVAILABLE).count()
        return individual if obj.rooms.exists() else obj.total_rooms
