import csv
from datetime import date, timedelta
from decimal import Decimal
from django.db.models import Q, Sum
from django.http import HttpResponse
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import (
    CanRecordPayment,
    IsStaffMember,
    filter_queryset_by_user_scope,
)
from apps.bookings.models import Booking
from apps.businesses.models import BusinessCategory
from apps.businesses.utils import ensure_core_businesses
from apps.inquiries.models import Inquiry
from apps.payments.models import Payment
from apps.payments.serializers import PaymentSerializer


def _compute_business_financials(business: BusinessCategory, property_id=None, start_date=None, end_date=None, booking_status=None):
    bookings_qs = Booking.objects.filter(business_category=business).exclude(
        status=Booking.Status.CANCELLED
    )
    payments_qs = Payment.objects.filter(
        business_category=business, status=Payment.Status.SUCCESSFUL
    )

    if property_id:
        bookings_qs = bookings_qs.filter(property_id=property_id)
        payments_qs = payments_qs.filter(booking__property_id=property_id)
    if booking_status:
        bookings_qs = bookings_qs.filter(status=booking_status)
    if start_date and end_date:
        sd = date.fromisoformat(start_date)
        ed = date.fromisoformat(end_date)
        bookings_qs = bookings_qs.filter(
            Q(event_date__range=(sd, ed))
            | Q(check_in_date__lt=ed + timedelta(days=1), check_out_date__gt=sd)
            | Q(booking_date__range=(sd, ed))
        )
        payments_qs = payments_qs.filter(payment_date__range=(sd, ed))

    total_booked = bookings_qs.aggregate(total=Sum("total_amount"))["total"] or Decimal("0.00")
    payments_received = payments_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

    # Outstanding across active bookings of this business (independent of payment date filter)
    paid_against_bookings = (
        Payment.objects.filter(
            booking__in=bookings_qs, status=Payment.Status.SUCCESSFUL
        ).aggregate(total=Sum("amount"))["total"]
        or Decimal("0.00")
    )
    outstanding = max(Decimal("0.00"), total_booked - paid_against_bookings)

    all_biz_bookings = Booking.objects.filter(business_category=business)
    if property_id:
        all_biz_bookings = all_biz_bookings.filter(property_id=property_id)

    inquiries_qs = Inquiry.objects.filter(business_category=business)
    if property_id:
        inquiries_qs = inquiries_qs.filter(property_id=property_id)

    return {
        "business_id": business.id,
        "business_slug": business.slug,
        "business_name": business.name,
        "total_inquiries": inquiries_qs.count(),
        "confirmed_bookings": all_biz_bookings.filter(
            status__in=[
                Booking.Status.CONFIRMED,
                Booking.Status.PARTIALLY_PAID,
                Booking.Status.FULLY_PAID,
            ]
        ).count(),
        "pending_holds": all_biz_bookings.filter(is_temporary_hold=True).exclude(
            status=Booking.Status.CANCELLED
        ).count(),
        "cancelled_bookings": all_biz_bookings.filter(
            status=Booking.Status.CANCELLED
        ).count(),
        "completed_bookings": all_biz_bookings.filter(
            status=Booking.Status.COMPLETED
        ).count(),
        "total_revenue_booked": f"{total_booked:.2f}",
        "payments_received": f"{payments_received:.2f}",
        "outstanding_balance": f"{outstanding:.2f}",
    }


class AdminPaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsStaffMember, CanRecordPayment]
    filterset_fields = [
        "business_category",
        "business_category__slug",
        "booking",
        "payment_method",
        "status",
    ]
    search_fields = [
        "payment_code",
        "transaction_reference",
        "booking__booking_code",
        "booking__customer__full_name",
        "booking__customer__phone",
    ]

    def get_queryset(self):
        qs = Payment.objects.select_related(
            "booking",
            "booking__customer",
            "booking__property",
            "business_category",
            "recorded_by",
        ).all()
        qs = filter_queryset_by_user_scope(
            qs,
            self.request.user,
            business_field="business_category_id",
            property_field="booking__property_id",
        )
        start_date = self.request.query_params.get("start_date")
        end_date = self.request.query_params.get("end_date")
        property_id = self.request.query_params.get("property")
        if start_date:
            qs = qs.filter(payment_date__gte=start_date)
        if end_date:
            qs = qs.filter(payment_date__lte=end_date)
        if property_id:
            qs = qs.filter(booking__property_id=property_id)
        return qs

    def perform_create(self, serializer):
        booking = serializer.validated_data["booking"]
        if not self.request.user.has_business_access(booking.business_category_id):
            raise PermissionDenied("You cannot record payments for this business.")
        if not self.request.user.has_property_access(booking.property_id):
            raise PermissionDenied("You cannot record payments for this property.")
        serializer.save()

    @action(detail=False, methods=["get"])
    def summary(self, request):
        """Business-separated payment summaries (never mixes records in business totals)."""
        ensure_core_businesses()
        business_slug = request.query_params.get("business")
        property_id = request.query_params.get("property")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")

        businesses = BusinessCategory.objects.filter(is_active=True).order_by(
            "display_order"
        )
        if not request.user.is_super_admin:
            businesses = businesses.filter(
                id__in=request.user.assigned_businesses.values_list("id", flat=True)
            )
        if business_slug:
            businesses = businesses.filter(slug=business_slug)

        per_business = {}
        for biz in businesses:
            per_business[biz.slug] = _compute_business_financials(
                biz,
                property_id=property_id,
                start_date=start_date,
                end_date=end_date,
            )

        return Response({"businesses": per_business})

    @action(detail=False, methods=["get"])
    def export(self, request):
        """Exports filtered business payment history to CSV."""
        qs = self.filter_queryset(self.get_queryset())
        biz_slug = request.query_params.get("business_category__slug") or "all-businesses"
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = (
            f'attachment; filename="payments-{biz_slug}.csv"'
        )

        writer = csv.writer(response)
        writer.writerow(
            [
                "Payment Code",
                "Business",
                "Property",
                "Booking Code",
                "Customer",
                "Payment Date",
                "Method",
                "Reference ID",
                "Amount",
                "Status",
                "Recorded By",
                "Notes",
            ]
        )
        for p in qs:
            writer.writerow(
                [
                    p.payment_code,
                    p.business_category.name,
                    p.booking.property.name,
                    p.booking.booking_code,
                    p.booking.customer.full_name,
                    p.payment_date.isoformat(),
                    p.get_payment_method_display(),
                    p.transaction_reference,
                    str(p.amount),
                    p.get_status_display(),
                    p.recorded_by.username if p.recorded_by else "",
                    p.notes,
                ]
            )
        return response


class AdminDashboardView(APIView):
    """Centralized admin dashboard stats with strictly separated per-business breakdowns."""

    permission_classes = [IsStaffMember]

    def get(self, request):
        ensure_core_businesses()
        business_slug = request.query_params.get("business")
        property_id = request.query_params.get("property")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        booking_status = request.query_params.get("status")

        businesses = BusinessCategory.objects.filter(is_active=True).order_by(
            "display_order"
        )
        if not request.user.is_super_admin:
            businesses = businesses.filter(
                id__in=request.user.assigned_businesses.values_list("id", flat=True)
            )
        if business_slug:
            businesses = businesses.filter(slug=business_slug)

        by_business = {}
        combined_inquiries = 0
        combined_confirmed = 0
        combined_pending = 0
        combined_cancelled = 0
        combined_received = Decimal("0.00")
        combined_outstanding = Decimal("0.00")
        combined_revenue = Decimal("0.00")

        for biz in businesses:
            stats = _compute_business_financials(
                biz,
                property_id=property_id,
                start_date=start_date,
                end_date=end_date,
                booking_status=booking_status,
            )
            by_business[biz.slug] = stats
            combined_inquiries += stats["total_inquiries"]
            combined_confirmed += stats["confirmed_bookings"]
            combined_pending += stats["pending_holds"]
            combined_cancelled += stats["cancelled_bookings"]
            combined_received += Decimal(stats["payments_received"])
            combined_outstanding += Decimal(stats["outstanding_balance"])
            combined_revenue += Decimal(stats["total_revenue_booked"])

        recent_inquiries_qs = filter_queryset_by_user_scope(
            Inquiry.objects.select_related("business_category", "property"),
            request.user,
        )
        if business_slug:
            recent_inquiries_qs = recent_inquiries_qs.filter(
                business_category__slug=business_slug
            )
        if property_id:
            recent_inquiries_qs = recent_inquiries_qs.filter(property_id=property_id)

        recent_inquiries = [
            {
                "id": inq.id,
                "inquiry_code": inq.inquiry_code,
                "customer_name": inq.customer_name,
                "phone": inq.phone,
                "business_name": inq.business_category.name,
                "business_slug": inq.business_category.slug,
                "property_name": inq.property.name,
                "status": inq.status,
                "event_date": inq.event_date,
                "check_in_date": inq.check_in_date,
                "created_at": inq.created_at,
            }
            for inq in recent_inquiries_qs[:6]
        ]

        return Response(
            {
                "overall": {
                    "total_inquiries": combined_inquiries,
                    "total_confirmed_bookings": combined_confirmed,
                    "pending_bookings": combined_pending,
                    "cancelled_bookings": combined_cancelled,
                    "total_payments_received": f"{combined_received:.2f}",
                    "outstanding_payments": f"{combined_outstanding:.2f}",
                    "combined_revenue_booked": f"{combined_revenue:.2f}",
                },
                "by_business": by_business,
                "recent_inquiries": recent_inquiries,
            }
        )


class AdminReportsView(APIView):
    """Separate business-wise financial & booking analytics reports."""

    permission_classes = [IsStaffMember]

    def get(self, request):
        ensure_core_businesses()
        business_slug = request.query_params.get("business")
        property_id = request.query_params.get("property")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")

        businesses = BusinessCategory.objects.filter(is_active=True).order_by(
            "display_order"
        )
        if not request.user.is_super_admin:
            businesses = businesses.filter(
                id__in=request.user.assigned_businesses.values_list("id", flat=True)
            )
        if business_slug:
            businesses = businesses.filter(slug=business_slug)

        reports = []
        for biz in businesses:
            fin = _compute_business_financials(
                biz, property_id=property_id, start_date=start_date, end_date=end_date
            )
            method_breakdown = (
                Payment.objects.filter(
                    business_category=biz, status=Payment.Status.SUCCESSFUL
                )
                .values("payment_method")
                .annotate(total=Sum("amount"))
            )
            fin["payment_methods"] = [
                {"method": row["payment_method"], "total": str(row["total"] or "0.00")}
                for row in method_breakdown
            ]
            reports.append(fin)

        return Response({"reports": reports})
