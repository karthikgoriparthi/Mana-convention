from datetime import date, datetime, time, timedelta
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsStaffMember, filter_queryset_by_user_scope
from apps.bookings.models import AvailabilityBlock, Booking
from apps.bookings.serializers import (
    AvailabilityBlockSerializer,
    BookingDetailSerializer,
    BookingListSerializer,
    BookingWriteSerializer,
)
from apps.bookings.services import (
    build_calendar_range,
    check_hall_availability,
    check_property_availability,
    check_room_category_availability,
)
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.properties.models import Property


def _parse_date(val: str, default_val: date) -> date:
    if not val:
        return default_val
    return date.fromisoformat(val)


def _parse_time(val: str):
    if not val:
        return None
    parts = val.split(":")
    return time(int(parts[0]), int(parts[1]))


class AvailabilityCheckView(APIView):
    """Real-time availability endpoint used by both public site and admin."""

    permission_classes = [AllowAny]

    def get(self, request):
        business_slug = request.query_params.get("business")
        property_id = request.query_params.get("property")
        hall_id = request.query_params.get("hall")
        room_category_id = request.query_params.get("room_category")
        rooms_param = request.query_params.get("rooms")
        event_date_str = request.query_params.get("event_date")
        start_time_str = request.query_params.get("start_time")
        end_time_str = request.query_params.get("end_time")
        check_in_str = request.query_params.get("check_in_date")
        check_out_str = request.query_params.get("check_out_date")

        try:
            rooms_req = max(1, int(request.query_params.get("rooms_required", 1) or 1))
            event_date = date.fromisoformat(event_date_str) if event_date_str else None
            check_in_date = date.fromisoformat(check_in_str) if check_in_str else None
            check_out_date = date.fromisoformat(check_out_str) if check_out_str else None
            start_time = _parse_time(start_time_str)
            end_time = _parse_time(end_time_str)
        except ValueError:
            return Response(
                {"detail": "Invalid date, time, or numeric parameter."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if hall_id and event_date:
            hall = Hall.objects.filter(id=hall_id).first()
            if not hall:
                return Response(
                    {"detail": "Hall not found."}, status=status.HTTP_404_NOT_FOUND
                )
            res = check_hall_availability(
                hall,
                event_date=event_date,
                start_time=start_time,
                end_time=end_time,
            )
            return Response({"type": "hall", "hall_id": hall.id, **res})

        if rooms_param and check_in_date and check_out_date:
            if check_out_date <= check_in_date:
                return Response(
                    {
                        "type": "validation",
                        "available": False,
                        "reason": "Check-out date must be after check-in date.",
                    }
                )
            try:
                room_ids = [int(x.strip()) for x in rooms_param.split(",") if x.strip()]
            except ValueError:
                return Response(
                    {"detail": "Invalid rooms parameter."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            selected_rooms = list(
                Room.objects.filter(id__in=room_ids)
                .select_related("room_category")
                .order_by("room_number")
            )
            if len(selected_rooms) != len(set(room_ids)):
                return Response(
                    {"detail": "One or more selected rooms not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            by_cat = {}
            for rm in selected_rooms:
                by_cat.setdefault(rm.room_category_id, []).append(rm)
            all_available = True
            reasons = []
            room_results = []
            for cat_id, cat_rooms in by_cat.items():
                cat = cat_rooms[0].room_category
                cat_res = check_room_category_availability(
                    cat,
                    check_in_date=check_in_date,
                    check_out_date=check_out_date,
                    rooms_requested=len(cat_rooms),
                    specific_room_ids=[r.id for r in cat_rooms],
                )
                if not cat_res["available"]:
                    all_available = False
                    reasons.append(cat_res["reason"])
                for r in cat_rooms:
                    single_res = check_room_category_availability(
                        cat,
                        check_in_date=check_in_date,
                        check_out_date=check_out_date,
                        rooms_requested=1,
                        specific_room_ids=[r.id],
                    )
                    room_results.append(
                        {
                            "id": r.id,
                            "room_number": r.room_number,
                            "category_name": cat.name,
                            **single_res,
                        }
                    )
            return Response(
                {
                    "type": "rooms",
                    "available": all_available,
                    "reason": " ".join(reasons)
                    if not all_available
                    else f"Selected room(s) ({', '.join(r.room_number for r in selected_rooms)}) are available.",
                    "rooms": room_results,
                }
            )

        if room_category_id and check_in_date and check_out_date:
            cat = RoomCategory.objects.filter(id=room_category_id).first()
            if not cat:
                return Response(
                    {"detail": "Room category not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            res = check_room_category_availability(
                cat,
                check_in_date=check_in_date,
                check_out_date=check_out_date,
                rooms_requested=rooms_req,
            )
            return Response({"type": "room_category", "room_category_id": cat.id, **res})

        # Aggregate check across halls or room categories for a property/business
        results = []
        if business_slug == "convention-hall" and event_date:
            if start_time and end_time and end_time <= start_time:
                return Response(
                    {
                        "type": "validation",
                        "available": False,
                        "reason": "Event end time must be after start time.",
                    }
                )
            halls = Hall.objects.filter(is_active=True).select_related("property")
            if property_id:
                halls = halls.filter(property_id=property_id)
            for h in halls:
                results.append(
                    {
                        "id": h.id,
                        "name": h.name,
                        "property_id": h.property_id,
                        "property_name": h.property.name,
                        "base_price": str(h.base_price),
                        **check_hall_availability(
                            h,
                            event_date=event_date,
                            start_time=start_time,
                            end_time=end_time,
                        ),
                    }
                )
            if results:
                return Response({"results": results})

            # Fallback to property-level availability when no individual halls are configured yet
            biz = BusinessCategory.objects.filter(slug="convention-hall").first()
            if biz and property_id:
                prop = Property.objects.filter(id=property_id, is_active=True).first()
                if not prop:
                    return Response(
                        {"detail": "Property not found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                res = check_property_availability(
                    business_category=biz,
                    property_obj=prop,
                    event_date=event_date,
                    start_time=start_time,
                    end_time=end_time,
                )
                return Response({"type": "property", "property_id": prop.id, **res})
            return Response({"results": []})

        if check_in_date and check_out_date:
            if check_out_date <= check_in_date:
                return Response(
                    {
                        "type": "validation",
                        "available": False,
                        "reason": "Check-out date must be after check-in date.",
                    }
                )
            cats = RoomCategory.objects.filter(is_active=True).select_related("property")
            if business_slug:
                cats = cats.filter(business_category__slug=business_slug)
            if property_id:
                cats = cats.filter(property_id=property_id)
            for c in cats:
                results.append(
                    {
                        "id": c.id,
                        "name": c.name,
                        "property_id": c.property_id,
                        "property_name": c.property.name,
                        "base_price_per_night": str(c.base_price_per_night),
                        **check_room_category_availability(
                            c,
                            check_in_date=check_in_date,
                            check_out_date=check_out_date,
                            rooms_requested=rooms_req,
                        ),
                    }
                )
            if results:
                room_units_qs = Room.objects.filter(
                    room_category__is_active=True
                ).select_related("room_category")
                if business_slug:
                    room_units_qs = room_units_qs.filter(
                        room_category__business_category__slug=business_slug
                    )
                if property_id:
                    room_units_qs = room_units_qs.filter(property_id=property_id)
                room_units = []
                for rm in room_units_qs.order_by("room_number"):
                    rm_res = check_room_category_availability(
                        rm.room_category,
                        check_in_date=check_in_date,
                        check_out_date=check_out_date,
                        rooms_requested=1,
                        specific_room_ids=[rm.id],
                    )
                    room_units.append(
                        {
                            "id": rm.id,
                            "room_number": rm.room_number,
                            "category_name": rm.room_category.name,
                            "available": rm_res["available"],
                            "reason": rm_res["reason"],
                        }
                    )
                return Response({"results": results, "room_units": room_units})

            # Fallback to property-level availability when no room categories are configured yet
            target_slug = business_slug or BusinessCategory.SlugChoices.ROOMS
            biz = BusinessCategory.objects.filter(slug=target_slug).first()
            if biz and property_id:
                prop = Property.objects.filter(id=property_id, is_active=True).first()
                if not prop:
                    return Response(
                        {"detail": "Property not found."},
                        status=status.HTTP_404_NOT_FOUND,
                    )
                res = check_property_availability(
                    business_category=biz,
                    property_obj=prop,
                    check_in_date=check_in_date,
                    check_out_date=check_out_date,
                )
                return Response({"type": "property", "property_id": prop.id, **res})
            return Response({"results": []})

        return Response(
            {
                "detail": "Provide either (hall/business + event_date) or (room_category/business + check_in_date + check_out_date)."
            },
            status=status.HTTP_400_BAD_REQUEST,
        )


class AdminBookingViewSet(viewsets.ModelViewSet):
    permission_classes = [IsStaffMember]
    search_fields = [
        "booking_code",
        "customer__full_name",
        "customer__phone",
        "customer__email",
        "event_type",
    ]
    filterset_fields = [
        "business_category",
        "business_category__slug",
        "property",
        "status",
        "is_temporary_hold",
    ]

    def get_queryset(self):
        qs = (
            Booking.objects.select_related(
                "business_category", "property", "customer", "source_inquiry"
            )
            .prefetch_related(
                "resources__hall",
                "resources__room_category",
                "resources__room",
                "resources__facility",
                "payments__recorded_by",
            )
            .all()
        )
        qs = filter_queryset_by_user_scope(qs, self.request.user)

        start_date = self.request.query_params.get("start_date")
        end_date = self.request.query_params.get("end_date")
        if start_date and end_date:
            sd = date.fromisoformat(start_date)
            ed = date.fromisoformat(end_date)
            qs = qs.filter(
                Q(event_date__range=(sd, ed))
                | Q(check_in_date__lt=ed + timedelta(days=1), check_out_date__gt=sd)
            )
        return qs

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return BookingWriteSerializer
        if self.action == "retrieve":
            return BookingDetailSerializer
        return BookingListSerializer

    def perform_create(self, serializer):
        business = serializer.validated_data["business_category"]
        prop = serializer.validated_data["property"]
        if not self.request.user.has_business_access(business.id):
            raise PermissionDenied("You do not have access to this business.")
        if not self.request.user.has_property_access(prop.id):
            raise PermissionDenied("You do not have access to this property.")
        serializer.save()

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        booking = self.get_object()
        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=["status", "updated_at"])
        return Response(BookingDetailSerializer(booking).data)


class AdminCalendarView(APIView):
    """Interactive booking calendar endpoint supporting Monthly, Weekly, and Daily views."""

    permission_classes = [IsStaffMember]

    def get(self, request):
        today = timezone.localdate()
        default_start = today.replace(day=1)
        next_month = (default_start + timedelta(days=32)).replace(day=1)
        default_end = next_month - timedelta(days=1)

        try:
            start_d = _parse_date(request.query_params.get("start_date"), default_start)
            end_d = _parse_date(request.query_params.get("end_date"), default_end)
        except ValueError:
            return Response(
                {"detail": "Invalid date format. Use YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (end_d - start_d).days > 62:
            end_d = start_d + timedelta(days=62)

        now = timezone.now()
        bookings_qs = (
            Booking.objects.exclude(status=Booking.Status.CANCELLED)
            .exclude(is_temporary_hold=True, hold_expires_at__lte=now)
            .filter(
                Q(event_date__range=(start_d, end_d))
                | Q(
                    check_in_date__lt=end_d + timedelta(days=1),
                    check_out_date__gt=start_d,
                )
            )
        )
        bookings_qs = filter_queryset_by_user_scope(bookings_qs, request.user)

        blocks_qs = AvailabilityBlock.objects.exclude(
            block_type=AvailabilityBlock.BlockType.TEMPORARY_HOLD,
            expires_at__lte=now,
        ).filter(start_date__lte=end_d, end_date__gte=start_d)
        blocks_qs = filter_queryset_by_user_scope(blocks_qs, request.user)

        business_slug = request.query_params.get("business")
        property_id = request.query_params.get("property")
        search = (request.query_params.get("search") or "").strip()

        if business_slug:
            bookings_qs = bookings_qs.filter(business_category__slug=business_slug)
            blocks_qs = blocks_qs.filter(business_category__slug=business_slug)
        if property_id:
            bookings_qs = bookings_qs.filter(property_id=property_id)
            blocks_qs = blocks_qs.filter(property_id=property_id)
        if search:
            bookings_qs = bookings_qs.filter(
                Q(customer__full_name__icontains=search)
                | Q(customer__phone__icontains=search)
                | Q(booking_code__icontains=search)
            )

        days = build_calendar_range(start_d, end_d, bookings_qs, blocks_qs)
        return Response(
            {
                "start_date": start_d.isoformat(),
                "end_date": end_d.isoformat(),
                "days": days,
            }
        )


class AdminAvailabilityBlockViewSet(viewsets.ModelViewSet):
    serializer_class = AvailabilityBlockSerializer
    permission_classes = [IsStaffMember]
    filterset_fields = ["business_category", "business_category__slug", "property", "block_type"]

    def get_queryset(self):
        qs = AvailabilityBlock.objects.select_related(
            "business_category", "property", "hall", "room_category", "room"
        ).all()
        return filter_queryset_by_user_scope(qs, self.request.user)

    def perform_create(self, serializer):
        business = serializer.validated_data["business_category"]
        if not self.request.user.has_business_access(business.id):
            raise PermissionDenied("You do not have access to this business.")
        serializer.save(created_by=self.request.user)
