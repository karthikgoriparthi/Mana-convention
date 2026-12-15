from decimal import Decimal
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from apps.bookings.models import AvailabilityBlock, Booking, BookingResource
from apps.bookings.services import validate_and_lock_booking_resources
from apps.customers.models import Customer
from apps.payments.models import Payment


class BookingResourceSerializer(serializers.ModelSerializer):
    hall_name = serializers.CharField(source="hall.name", read_only=True)
    room_category_name = serializers.CharField(
        source="room_category.name", read_only=True
    )
    room_number = serializers.CharField(source="room.room_number", read_only=True)
    facility_name = serializers.CharField(source="facility.name", read_only=True)

    class Meta:
        model = BookingResource
        fields = [
            "id",
            "hall",
            "hall_name",
            "room_category",
            "room_category_name",
            "room",
            "room_number",
            "facility",
            "facility_name",
            "quantity",
            "unit_price",
            "notes",
        ]


class BookingPaymentInlineSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            "id",
            "payment_code",
            "amount",
            "payment_date",
            "payment_method",
            "transaction_reference",
            "status",
            "notes",
            "recorded_by_name",
            "created_at",
        ]

    def get_recorded_by_name(self, obj):
        if obj.recorded_by:
            return obj.recorded_by.get_full_name() or obj.recorded_by.username
        return None


class BookingListSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    customer_phone = serializers.CharField(source="customer.phone", read_only=True)
    customer_email = serializers.CharField(source="customer.email", read_only=True)
    total_paid = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )
    remaining_balance = serializers.DecimalField(
        max_digits=12, decimal_places=2, read_only=True
    )
    payment_status_label = serializers.CharField(read_only=True)
    resources = BookingResourceSerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id",
            "booking_code",
            "business_category",
            "business_name",
            "business_slug",
            "property",
            "property_name",
            "customer",
            "customer_name",
            "customer_phone",
            "customer_email",
            "source_inquiry",
            "status",
            "is_temporary_hold",
            "hold_expires_at",
            "booking_date",
            "event_type",
            "event_date",
            "event_start_time",
            "event_end_time",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "expected_guests",
            "rooms_count",
            "total_amount",
            "total_paid",
            "remaining_balance",
            "payment_status_label",
            "resources",
            "created_at",
        ]


class BookingDetailSerializer(BookingListSerializer):
    customer_details = serializers.SerializerMethodField()
    payments = BookingPaymentInlineSerializer(many=True, read_only=True)

    class Meta(BookingListSerializer.Meta):
        fields = BookingListSerializer.Meta.fields + [
            "customer_details",
            "additional_requirements",
            "special_instructions",
            "payments",
            "updated_at",
        ]

    def get_customer_details(self, obj):
        c = obj.customer
        return {
            "id": c.id,
            "full_name": c.full_name,
            "phone": c.phone,
            "email": c.email,
            "address": c.address,
        }


class BookingWriteSerializer(serializers.ModelSerializer):
    resources = BookingResourceSerializer(many=True, required=False)
    customer_name = serializers.CharField(write_only=True, required=False)
    customer_phone = serializers.CharField(write_only=True, required=False)
    customer_email = serializers.EmailField(
        write_only=True, required=False, allow_blank=True, allow_null=True
    )
    customer_address = serializers.CharField(
        write_only=True, required=False, allow_blank=True, allow_null=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "booking_code",
            "business_category",
            "property",
            "customer",
            "customer_name",
            "customer_phone",
            "customer_email",
            "customer_address",
            "source_inquiry",
            "status",
            "is_temporary_hold",
            "hold_expires_at",
            "event_type",
            "event_date",
            "event_start_time",
            "event_end_time",
            "check_in_date",
            "check_out_date",
            "adults",
            "children",
            "expected_guests",
            "rooms_count",
            "total_amount",
            "additional_requirements",
            "special_instructions",
            "resources",
        ]
        read_only_fields = ["id", "booking_code"]
        extra_kwargs = {
            "customer": {"required": False},
            "total_amount": {"required": False},
        }

    def to_internal_value(self, data):
        if isinstance(data, dict):
            cleaned = dict(data)
            for nullable_key in (
                "event_date",
                "event_start_time",
                "event_end_time",
                "check_in_date",
                "check_out_date",
                "hold_expires_at",
                "source_inquiry",
            ):
                if cleaned.get(nullable_key) == "":
                    cleaned[nullable_key] = None
            if cleaned.get("total_amount") in ("", None):
                cleaned["total_amount"] = "0.00"
            data = cleaned
        return super().to_internal_value(data)

    def validate(self, attrs):
        biz = attrs.get(
            "business_category", getattr(self.instance, "business_category", None)
        )
        event_date = attrs.get(
            "event_date", getattr(self.instance, "event_date", None)
        )
        check_in = attrs.get(
            "check_in_date", getattr(self.instance, "check_in_date", None)
        )
        check_out = attrs.get(
            "check_out_date", getattr(self.instance, "check_out_date", None)
        )
        if biz and biz.slug == "convention-hall":
            if not event_date:
                raise serializers.ValidationError(
                    {"event_date": "Event date is required for a Convention Hall booking."}
                )
        elif biz and biz.slug in ("resort", "rooms"):
            if not check_in or not check_out:
                raise serializers.ValidationError(
                    {"check_in_date": "Check-in and check-out dates are required."}
                )
        if check_in and check_out and check_out <= check_in:
            raise serializers.ValidationError(
                {"check_out_date": "Check-out date must be after check-in date."}
            )
        start_t = attrs.get(
            "event_start_time", getattr(self.instance, "event_start_time", None)
        )
        end_t = attrs.get(
            "event_end_time", getattr(self.instance, "event_end_time", None)
        )
        if start_t and end_t and end_t <= start_t:
            raise serializers.ValidationError(
                {"event_end_time": "Event end time must be after start time."}
            )
        total_amount = attrs.get("total_amount")
        if total_amount is not None and Decimal(total_amount) < Decimal("0.00"):
            raise serializers.ValidationError(
                {"total_amount": "Total amount cannot be negative."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        resources_data = validated_data.pop("resources", [])
        c_name = (validated_data.pop("customer_name", "") or "").strip()
        c_phone = (validated_data.pop("customer_phone", "") or "").strip()
        c_email = validated_data.pop("customer_email", "") or ""
        c_addr = validated_data.pop("customer_address", "") or ""

        customer = validated_data.get("customer")
        if not customer:
            if not c_name or not c_phone:
                raise serializers.ValidationError(
                    {"customer": "Provide an existing customer or customer_name & customer_phone."}
                )
            customer, _ = Customer.find_or_create_for_contact(
                full_name=c_name, phone=c_phone, email=c_email, address=c_addr
            )
            validated_data["customer"] = customer

        business = validated_data["business_category"]
        prop = validated_data["property"]

        try:
            validate_and_lock_booking_resources(
                business_category=business,
                property_obj=prop,
                resources_payload=[
                    {
                        "hall": r["hall"].id if r.get("hall") else None,
                        "room_category": (
                            r["room_category"].id if r.get("room_category") else None
                        ),
                        "room": r["room"].id if r.get("room") else None,
                        "quantity": r.get("quantity", 1),
                    }
                    for r in resources_data
                ],
                event_date=validated_data.get("event_date"),
                event_start_time=validated_data.get("event_start_time"),
                event_end_time=validated_data.get("event_end_time"),
                check_in_date=validated_data.get("check_in_date"),
                check_out_date=validated_data.get("check_out_date"),
            )
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"availability": list(exc.messages)})

        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data["created_by"] = request.user

        booking = Booking.objects.create(**validated_data)
        for r in resources_data:
            if r.get("room") and not r.get("room_category"):
                r["room_category"] = r["room"].room_category
            if r.get("room_category") and (r.get("unit_price") is None or r.get("unit_price") == Decimal("0.00")):
                r["unit_price"] = r["room_category"].base_price_per_night
            BookingResource.objects.create(booking=booking, **r)
        return booking

    @transaction.atomic
    def update(self, instance, validated_data):
        resources_data = validated_data.pop("resources", None)
        validated_data.pop("customer_name", None)
        validated_data.pop("customer_phone", None)
        validated_data.pop("customer_email", None)
        validated_data.pop("customer_address", None)

        new_status = validated_data.get("status", instance.status)
        availability_fields = (
            "business_category",
            "property",
            "event_date",
            "event_start_time",
            "event_end_time",
            "check_in_date",
            "check_out_date",
            "rooms_count",
        )
        schedule_or_resource_changed = (
            resources_data is not None
            or any(
                field in validated_data and validated_data[field] != getattr(instance, field)
                for field in availability_fields
            )
            or (
                instance.status == Booking.Status.CANCELLED
                and new_status != Booking.Status.CANCELLED
            )
        )

        if new_status != Booking.Status.CANCELLED and schedule_or_resource_changed:
            payload_to_check = (
                [
                    {
                        "hall": r["hall"].id if r.get("hall") else None,
                        "room_category": (
                            r["room_category"].id if r.get("room_category") else None
                        ),
                        "room": r["room"].id if r.get("room") else None,
                        "quantity": r.get("quantity", 1),
                    }
                    for r in resources_data
                ]
                if resources_data is not None
                else [
                    {
                        "hall": r.hall_id,
                        "room_category": r.room_category_id,
                        "room": r.room_id,
                        "quantity": r.quantity,
                    }
                    for r in instance.resources.all()
                ]
            )
            try:
                validate_and_lock_booking_resources(
                    business_category=validated_data.get(
                        "business_category", instance.business_category
                    ),
                    property_obj=validated_data.get("property", instance.property),
                    resources_payload=payload_to_check,
                    event_date=validated_data.get("event_date", instance.event_date),
                    event_start_time=validated_data.get(
                        "event_start_time", instance.event_start_time
                    ),
                    event_end_time=validated_data.get(
                        "event_end_time", instance.event_end_time
                    ),
                    check_in_date=validated_data.get(
                        "check_in_date", instance.check_in_date
                    ),
                    check_out_date=validated_data.get(
                        "check_out_date", instance.check_out_date
                    ),
                    exclude_booking_id=instance.id,
                )
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"availability": list(exc.messages)})

        amount_changed = (
            "total_amount" in validated_data
            and validated_data["total_amount"] != instance.total_amount
        )
        explicit_status = "status" in validated_data

        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if resources_data is not None:
            instance.resources.all().delete()
            for r in resources_data:
                if r.get("room") and not r.get("room_category"):
                    r["room_category"] = r["room"].room_category
                if r.get("room_category") and (r.get("unit_price") is None or r.get("unit_price") == Decimal("0.00")):
                    r["unit_price"] = r["room_category"].base_price_per_night
                BookingResource.objects.create(booking=instance, **r)

        if amount_changed and not explicit_status:
            instance.sync_payment_status()
        return instance


class AvailabilityBlockSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    property_name = serializers.CharField(source="property.name", read_only=True)

    class Meta:
        model = AvailabilityBlock
        fields = [
            "id",
            "business_category",
            "business_name",
            "property",
            "property_name",
            "hall",
            "room_category",
            "room",
            "block_type",
            "start_date",
            "end_date",
            "start_time",
            "end_time",
            "quantity_blocked",
            "reason",
            "expires_at",
            "created_by",
            "created_at",
        ]
        read_only_fields = ["created_by", "created_at"]

    def validate(self, attrs):
        start_d = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end_d = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start_d and end_d and end_d < start_d:
            raise serializers.ValidationError(
                {"end_date": "End date cannot be before start date."}
            )
        return attrs
