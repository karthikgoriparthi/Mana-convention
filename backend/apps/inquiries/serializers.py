from rest_framework import serializers

from apps.customers.models import Customer
from apps.inquiries.models import ContactMessage, Inquiry


class PublicInquiryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inquiry
        fields = [
            "id",
            "inquiry_code",
            "business_category",
            "property",
            "hall",
            "room_category",
            "rooms",
            "customer_name",
            "phone",
            "email",
            "event_type",
            "event_date",
            "event_start_time",
            "event_end_time",
            "expected_guests",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "rooms_required",
            "additional_requirements",
            "special_instructions",
        ]
        read_only_fields = ["id", "inquiry_code"]
        extra_kwargs = {
            "email": {"allow_blank": True, "allow_null": True, "required": False},
            "rooms": {"required": False},
        }

    def to_internal_value(self, data):
        if isinstance(data, dict):
            cleaned = dict(data)
            for nullable_key in (
                "hall",
                "room_category",
                "event_date",
                "event_start_time",
                "event_end_time",
                "check_in_date",
                "check_out_date",
            ):
                if cleaned.get(nullable_key) == "":
                    cleaned[nullable_key] = None
            data = cleaned
        return super().to_internal_value(data)

    def validate(self, attrs):
        biz = attrs.get("business_category")
        prop = attrs.get("property")
        hall = attrs.get("hall")
        room_cat = attrs.get("room_category")
        selected_rooms = attrs.get("rooms") or []
        if hall and prop and hall.property_id != prop.id:
            raise serializers.ValidationError(
                {"hall": "Selected hall does not belong to the chosen property."}
            )
        if room_cat and prop and room_cat.property_id != prop.id:
            raise serializers.ValidationError(
                {"room_category": "Selected room category does not belong to the chosen property."}
            )
        for rm in selected_rooms:
            if prop and rm.property_id != prop.id:
                raise serializers.ValidationError(
                    {"rooms": f"Room {rm.room_number} does not belong to the chosen property."}
                )
        if biz and biz.slug == "convention-hall":
            if not attrs.get("event_date"):
                raise serializers.ValidationError(
                    {"event_date": "Please select a preferred event date."}
                )
        elif biz and biz.slug in ("resort", "rooms"):
            check_in = attrs.get("check_in_date")
            check_out = attrs.get("check_out_date")
            if not check_in or not check_out:
                raise serializers.ValidationError(
                    {"check_in_date": "Please select check-in and check-out dates."}
                )
            if check_out <= check_in:
                raise serializers.ValidationError(
                    {"check_out_date": "Check-out date must be after check-in date."}
                )

        start_t = attrs.get("event_start_time")
        end_t = attrs.get("event_end_time")
        if start_t and end_t and end_t <= start_t:
            raise serializers.ValidationError(
                {"event_end_time": "Event end time must be after start time."}
            )
        return attrs

    def create(self, validated_data):
        selected_rooms = validated_data.pop("rooms", [])
        if selected_rooms:
            validated_data["rooms_required"] = len(selected_rooms)
            cat_ids = {r.room_category_id for r in selected_rooms}
            if len(cat_ids) == 1 and not validated_data.get("room_category"):
                validated_data["room_category_id"] = next(iter(cat_ids))
        customer, _ = Customer.find_or_create_for_contact(
            full_name=validated_data["customer_name"],
            phone=validated_data["phone"],
            email=validated_data.get("email") or "",
        )
        validated_data["email"] = validated_data.get("email") or ""
        validated_data["customer"] = customer
        validated_data["status"] = Inquiry.Status.NEW
        inquiry = super().create(validated_data)
        if selected_rooms:
            inquiry.rooms.set(selected_rooms)
        return inquiry


class AdminInquirySerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)
    hall_name = serializers.CharField(source="hall.name", read_only=True)
    room_category_name = serializers.CharField(
        source="room_category.name", read_only=True
    )
    room_numbers = serializers.SerializerMethodField()
    converted_booking_id = serializers.IntegerField(
        source="converted_booking.id", read_only=True
    )
    converted_booking_code = serializers.CharField(
        source="converted_booking.booking_code", read_only=True
    )

    class Meta:
        model = Inquiry
        fields = [
            "id",
            "inquiry_code",
            "business_category",
            "business_name",
            "business_slug",
            "property",
            "property_name",
            "customer",
            "hall",
            "hall_name",
            "room_category",
            "room_category_name",
            "rooms",
            "room_numbers",
            "customer_name",
            "phone",
            "email",
            "event_type",
            "event_date",
            "event_start_time",
            "event_end_time",
            "expected_guests",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "rooms_required",
            "additional_requirements",
            "special_instructions",
            "status",
            "admin_notes",
            "assigned_to",
            "converted_booking_id",
            "converted_booking_code",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "inquiry_code", "customer", "created_at", "updated_at"]

    def get_room_numbers(self, obj):
        return sorted([r.room_number for r in obj.rooms.all()])


class ContactMessageSerializer(serializers.ModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = ContactMessage
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "property",
            "property_name",
            "subject",
            "message",
            "is_resolved",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
