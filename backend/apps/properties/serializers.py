import json
from rest_framework import serializers

from apps.businesses.utils import MultipartBooleanDefaultMixin
from apps.properties.models import Facility, Property, PropertyBusiness


class FacilitySerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )

    class Meta:
        model = Facility
        fields = [
            "id",
            "property",
            "property_name",
            "business_category",
            "business_name",
            "name",
            "category_tag",
            "description",
            "icon_name",
            "image",
            "is_active",
            "created_at",
            "updated_at",
        ]


class PropertyBusinessSerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = PropertyBusiness
        fields = [
            "id",
            "property",
            "property_name",
            "business_category",
            "business_slug",
            "business_name",
            "custom_description",
            "pricing_summary",
            "contact_phone",
            "contact_email",
            "is_active",
        ]


class PropertySerializer(MultipartBooleanDefaultMixin, serializers.ModelSerializer):
    property_businesses = PropertyBusinessSerializer(many=True, read_only=True)
    facilities = FacilitySerializer(many=True, read_only=True)
    business_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )

    class Meta:
        model = Property
        fields = [
            "id",
            "name",
            "slug",
            "address",
            "city",
            "state",
            "postal_code",
            "country",
            "phone",
            "email",
            "google_maps_embed_url",
            "google_maps_link",
            "description",
            "featured_image",
            "property_businesses",
            "facilities",
            "business_ids",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def to_internal_value(self, data):
        # Support JSON stringified business_ids when submitted via multipart/form-data
        if hasattr(data, "copy"):
            mutable = data.copy()
            raw_biz = mutable.get("business_ids")
            if isinstance(raw_biz, str):
                try:
                    parsed = json.loads(raw_biz)
                    if isinstance(parsed, list):
                        if hasattr(mutable, "setlist"):
                            mutable.setlist("business_ids", [str(x) for x in parsed])
                        else:
                            mutable["business_ids"] = parsed
                except Exception:
                    pass
            data = mutable
        return super().to_internal_value(data)

    def create(self, validated_data):
        business_ids = validated_data.pop("business_ids", [])
        prop = super().create(validated_data)
        for biz_id in business_ids:
            PropertyBusiness.objects.get_or_create(
                property=prop, business_category_id=biz_id
            )
        return prop

    def update(self, instance, validated_data):
        business_ids = validated_data.pop("business_ids", None)
        prop = super().update(instance, validated_data)
        if business_ids is not None:
            PropertyBusiness.objects.filter(property=prop).exclude(
                business_category_id__in=business_ids
            ).delete()
            for biz_id in business_ids:
                PropertyBusiness.objects.get_or_create(
                    property=prop, business_category_id=biz_id
                )
        return prop
