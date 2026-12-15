from decimal import Decimal, InvalidOperation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsStaffMember, filter_queryset_by_user_scope
from apps.bookings.models import Booking, BookingResource
from apps.bookings.serializers import BookingDetailSerializer
from apps.bookings.services import validate_and_lock_booking_resources
from apps.businesses.models import Hall, Room, RoomCategory
from apps.inquiries.models import ContactMessage, Inquiry
from apps.inquiries.serializers import (
    AdminInquirySerializer,
    ContactMessageSerializer,
    PublicInquiryCreateSerializer,
)


class PublicInquiryCreateView(generics.CreateAPIView):
    queryset = Inquiry.objects.all()
    serializer_class = PublicInquiryCreateSerializer
    permission_classes = [AllowAny]


class PublicContactCreateView(generics.CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]


class AdminInquiryViewSet(viewsets.ModelViewSet):
    serializer_class = AdminInquirySerializer
    permission_classes = [IsStaffMember]
    filterset_fields = [
        "business_category",
        "business_category__slug",
        "property",
        "status",
    ]
    search_fields = [
        "inquiry_code",
        "customer_name",
        "phone",
        "email",
        "event_type",
    ]

    def get_queryset(self):
        qs = (
            Inquiry.objects.select_related(
                "business_category",
                "property",
                "customer",
                "hall",
                "room_category",
                "assigned_to",
            )
            .prefetch_related("rooms")
            .all()
        )
        return filter_queryset_by_user_scope(qs, self.request.user)

    def perform_update(self, serializer):
        if (
            not self.request.user.is_super_admin
            and not self.request.user.can_manage_inquiries
            and self.request.user.role == "STAFF"
        ):
            raise PermissionDenied("You do not have permission to modify inquiries.")
        serializer.save()

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def convert(self, request, pk=None):
        """Converts an inquiry into a confirmed Booking (or temporary hold) with atomic availability check."""
        inquiry = self.get_object()
        if hasattr(inquiry, "converted_booking") and inquiry.converted_booking:
            return Response(
                {"detail": "This inquiry has already been converted to a booking."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        hall_id = request.data.get("hall") or inquiry.hall_id
        room_cat_id = request.data.get("room_category") or inquiry.room_category_id
        room_id = request.data.get("room") or None
        raw_rooms = request.data.get("rooms")
        raw_total_amount = request.data.get("total_amount")
        raw_hold = request.data.get("is_temporary_hold", False)
        is_temp_hold = (
            raw_hold.strip().lower() in ("true", "1", "yes")
            if isinstance(raw_hold, str)
            else bool(raw_hold)
        )
        hold_expires_at = request.data.get("hold_expires_at") or None
        try:
            rooms_count = max(
                1, int(request.data.get("rooms_count") or inquiry.rooms_required or 1)
            )
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid rooms_count value."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_room_ids = []
        if isinstance(raw_rooms, list) and len(raw_rooms) > 0:
            try:
                selected_room_ids = [int(x) for x in raw_rooms]
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid rooms list."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        elif not room_id:
            selected_room_ids = list(inquiry.rooms.values_list("id", flat=True))

        resources_payload = []
        unit_price = Decimal("0.00")
        nightly_sum = Decimal("0.00")

        if hall_id:
            hall = Hall.objects.filter(id=hall_id, property=inquiry.property).first()
            if not hall:
                return Response(
                    {"detail": "Selected hall not found for this property."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            unit_price = hall.base_price
            resources_payload.append(
                {"hall": hall.id, "quantity": 1, "unit_price": unit_price}
            )
        elif selected_room_ids:
            room_objs = list(
                Room.objects.filter(id__in=selected_room_ids, property=inquiry.property)
                .select_related("room_category")
                .order_by("room_number")
            )
            if len(room_objs) != len(set(selected_room_ids)):
                return Response(
                    {"detail": "One or more selected rooms do not belong to this property."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            rooms_count = len(room_objs)
            for rm in room_objs:
                price = rm.room_category.base_price_per_night
                nightly_sum += price
                resources_payload.append(
                    {
                        "room_category": rm.room_category_id,
                        "room": rm.id,
                        "quantity": 1,
                        "unit_price": price,
                    }
                )
        elif room_cat_id:
            cat = RoomCategory.objects.filter(
                id=room_cat_id, property=inquiry.property
            ).first()
            if not cat:
                return Response(
                    {"detail": "Selected room category not found for this property."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            unit_price = cat.base_price_per_night
            resources_payload.append(
                {
                    "room_category": cat.id,
                    "room": room_id,
                    "quantity": rooms_count,
                    "unit_price": unit_price,
                }
            )

        try:
            validate_and_lock_booking_resources(
                business_category=inquiry.business_category,
                property_obj=inquiry.property,
                resources_payload=resources_payload,
                event_date=inquiry.event_date,
                event_start_time=inquiry.event_start_time,
                event_end_time=inquiry.event_end_time,
                check_in_date=inquiry.check_in_date,
                check_out_date=inquiry.check_out_date,
            )
        except DjangoValidationError as exc:
            return Response(
                {"detail": exc.messages[0], "errors": list(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if raw_total_amount in (None, ""):
            if hall_id:
                computed_total = unit_price
            elif selected_room_ids and inquiry.check_in_date and inquiry.check_out_date:
                nights = max(1, (inquiry.check_out_date - inquiry.check_in_date).days)
                computed_total = nightly_sum * nights
            elif room_cat_id and inquiry.check_in_date and inquiry.check_out_date:
                nights = max(1, (inquiry.check_out_date - inquiry.check_in_date).days)
                computed_total = unit_price * nights * rooms_count
            else:
                computed_total = Decimal("0.00")
        else:
            try:
                computed_total = Decimal(str(raw_total_amount))
            except (InvalidOperation, ValueError):
                return Response(
                    {"detail": "Invalid total_amount value."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if computed_total < Decimal("0.00"):
                return Response(
                    {"detail": "Total amount cannot be negative."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        booking = Booking.objects.create(
            business_category=inquiry.business_category,
            property=inquiry.property,
            customer=inquiry.customer,
            source_inquiry=inquiry,
            status=Booking.Status.CONFIRMED,
            is_temporary_hold=is_temp_hold,
            hold_expires_at=hold_expires_at,
            event_type=inquiry.event_type,
            event_date=inquiry.event_date,
            event_start_time=inquiry.event_start_time,
            event_end_time=inquiry.event_end_time,
            check_in_date=inquiry.check_in_date,
            check_out_date=inquiry.check_out_date,
            adults=inquiry.adults,
            children=inquiry.children,
            expected_guests=inquiry.expected_guests,
            rooms_count=rooms_count,
            total_amount=computed_total,
            additional_requirements=inquiry.additional_requirements,
            special_instructions=inquiry.special_instructions,
            created_by=request.user,
        )

        for res in resources_payload:
            BookingResource.objects.create(
                booking=booking,
                hall_id=res.get("hall"),
                room_category_id=res.get("room_category"),
                room_id=res.get("room"),
                quantity=res.get("quantity", 1),
                unit_price=res.get("unit_price", Decimal("0.00")),
            )

        inquiry.status = Inquiry.Status.CONVERTED
        inquiry.save(update_fields=["status", "updated_at"])

        return Response(
            BookingDetailSerializer(booking).data, status=status.HTTP_201_CREATED
        )


class AdminContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.select_related("property").all()
    serializer_class = ContactMessageSerializer
    permission_classes = [IsStaffMember]
    filterset_fields = ["is_resolved", "property"]
    search_fields = ["name", "email", "subject", "message"]
