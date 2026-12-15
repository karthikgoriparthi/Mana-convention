from decimal import Decimal
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Sum
from rest_framework import serializers

from apps.payments.models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    booking_code = serializers.CharField(source="booking.booking_code", read_only=True)
    booking_total_amount = serializers.DecimalField(
        source="booking.total_amount", max_digits=12, decimal_places=2, read_only=True
    )
    booking_remaining_balance = serializers.DecimalField(
        source="booking.remaining_balance",
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )
    business_name = serializers.CharField(
        source="business_category.name", read_only=True
    )
    business_slug = serializers.CharField(
        source="business_category.slug", read_only=True
    )
    property_name = serializers.CharField(
        source="booking.property.name", read_only=True
    )
    customer_name = serializers.CharField(
        source="booking.customer.full_name", read_only=True
    )
    customer_phone = serializers.CharField(
        source="booking.customer.phone", read_only=True
    )
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            "id",
            "payment_code",
            "booking",
            "booking_code",
            "booking_total_amount",
            "booking_remaining_balance",
            "business_category",
            "business_name",
            "business_slug",
            "property_name",
            "customer_name",
            "customer_phone",
            "amount",
            "payment_date",
            "payment_method",
            "transaction_reference",
            "status",
            "is_overpayment_override",
            "notes",
            "recorded_by",
            "recorded_by_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "payment_code",
            "business_category",
            "recorded_by",
            "created_at",
            "updated_at",
        ]

    def get_recorded_by_name(self, obj):
        if obj.recorded_by:
            return obj.recorded_by.get_full_name() or obj.recorded_by.username
        return None

    def validate(self, attrs):
        booking = attrs.get("booking") or getattr(self.instance, "booking", None)
        amount = attrs.get("amount") or getattr(self.instance, "amount", None)
        pay_status = attrs.get("status") or getattr(
            self.instance, "status", Payment.Status.SUCCESSFUL
        )
        override = attrs.get(
            "is_overpayment_override",
            getattr(self.instance, "is_overpayment_override", False),
        )

        request = self.context.get("request")
        if override and request and not request.user.is_super_admin:
            raise serializers.ValidationError(
                {"is_overpayment_override": "Only Super Admin can authorize an overpayment adjustment."}
            )

        if amount is None or Decimal(amount) <= Decimal("0.00"):
            raise serializers.ValidationError(
                {"amount": "Payment amount must be greater than zero."}
            )

        if booking and pay_status == Payment.Status.SUCCESSFUL and not override:
            qs = Payment.objects.filter(
                booking=booking, status=Payment.Status.SUCCESSFUL
            )
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            already_paid = qs.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
            if already_paid + Decimal(amount) > booking.total_amount:
                remaining = max(Decimal("0.00"), booking.total_amount - already_paid)
                raise serializers.ValidationError(
                    {
                        "amount": f"Payment exceeds remaining booking balance ({remaining:.2f})."
                    }
                )
        return attrs

    def create(self, validated_data):
        booking = validated_data["booking"]
        validated_data["business_category"] = booking.business_category
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data["recorded_by"] = request.user
        try:
            return super().create(validated_data)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"detail": list(exc.messages)})

    def update(self, instance, validated_data):
        try:
            return super().update(instance, validated_data)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"detail": list(exc.messages)})
