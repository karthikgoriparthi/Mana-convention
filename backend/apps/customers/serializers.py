from django.db.models import Sum
from rest_framework import serializers

from apps.customers.models import Customer


class CustomerSerializer(serializers.ModelSerializer):
    inquiries_count = serializers.SerializerMethodField()
    bookings_count = serializers.SerializerMethodField()
    total_paid = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = [
            "id",
            "full_name",
            "phone",
            "normalized_phone",
            "email",
            "address",
            "notes",
            "needs_merge_review",
            "inquiries_count",
            "bookings_count",
            "total_paid",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["normalized_phone", "created_at", "updated_at"]

    def get_inquiries_count(self, obj):
        return obj.inquiries.count()

    def get_bookings_count(self, obj):
        return obj.bookings.count()

    def get_total_paid(self, obj):
        agg = obj.bookings.filter(payments__status="SUCCESSFUL").aggregate(
            total=Sum("payments__amount")
        )
        return str(agg["total"] or "0.00")


class CustomerDetailSerializer(CustomerSerializer):
    business_history = serializers.SerializerMethodField()
    inquiries = serializers.SerializerMethodField()
    bookings = serializers.SerializerMethodField()
    payments = serializers.SerializerMethodField()

    class Meta(CustomerSerializer.Meta):
        fields = CustomerSerializer.Meta.fields + [
            "business_history",
            "inquiries",
            "bookings",
            "payments",
        ]

    def get_business_history(self, obj):
        summary = {}
        for biz_slug, biz_name in [
            ("convention-hall", "Convention Hall"),
            ("resort", "Resort"),
            ("rooms", "Rooms / Accommodation"),
        ]:
            biz_bookings = obj.bookings.filter(business_category__slug=biz_slug)
            paid = (
                biz_bookings.filter(payments__status="SUCCESSFUL").aggregate(
                    total=Sum("payments__amount")
                )["total"]
                or 0
            )
            summary[biz_slug] = {
                "business_name": biz_name,
                "bookings_count": biz_bookings.count(),
                "total_paid": str(paid),
            }
        return summary

    def get_inquiries(self, obj):
        return [
            {
                "id": inq.id,
                "inquiry_code": inq.inquiry_code,
                "business_name": inq.business_category.name,
                "property_name": inq.property.name,
                "status": inq.status,
                "event_date": inq.event_date,
                "check_in_date": inq.check_in_date,
                "check_out_date": inq.check_out_date,
                "created_at": inq.created_at,
            }
            for inq in obj.inquiries.select_related("business_category", "property").all()
        ]

    def get_bookings(self, obj):
        return [
            {
                "id": b.id,
                "booking_code": b.booking_code,
                "business_name": b.business_category.name,
                "business_slug": b.business_category.slug,
                "property_name": b.property.name,
                "status": b.status,
                "event_date": b.event_date,
                "check_in_date": b.check_in_date,
                "check_out_date": b.check_out_date,
                "total_amount": str(b.total_amount),
                "total_paid": str(b.total_paid),
                "remaining_balance": str(b.remaining_balance),
            }
            for b in obj.bookings.select_related("business_category", "property").all()
        ]

    def get_payments(self, obj):
        from apps.payments.models import Payment

        payments = (
            Payment.objects.filter(booking__customer=obj)
            .select_related("booking", "business_category")
            .order_by("-payment_date", "-created_at")
        )
        return [
            {
                "id": p.id,
                "payment_code": p.payment_code,
                "booking_id": p.booking_id,
                "booking_code": p.booking.booking_code,
                "business_name": p.business_category.name,
                "business_slug": p.business_category.slug,
                "amount": str(p.amount),
                "payment_date": p.payment_date,
                "payment_method": p.payment_method,
                "status": p.status,
                "transaction_reference": p.transaction_reference,
            }
            for p in payments
        ]
