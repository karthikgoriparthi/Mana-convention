from datetime import date, datetime, time, timedelta
from typing import Optional
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.bookings.models import AvailabilityBlock, Booking, BookingResource
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.properties.models import Property


def _active_bookings_qs():
    now = timezone.now()
    return (
        Booking.objects.exclude(status=Booking.Status.CANCELLED)
        .exclude(is_temporary_hold=True, hold_expires_at__lte=now)
    )


def _active_blocks_qs():
    now = timezone.now()
    return AvailabilityBlock.objects.exclude(
        block_type=AvailabilityBlock.BlockType.TEMPORARY_HOLD,
        expires_at__lte=now,
    )


def _times_overlap(
    start_a: Optional[time],
    end_a: Optional[time],
    start_b: Optional[time],
    end_b: Optional[time],
) -> bool:
    if not start_a or not end_a or not start_b or not end_b:
        return True
    return start_a < end_b and start_b < end_a


def check_hall_availability(
    hall: Hall,
    event_date: date,
    start_time: Optional[time] = None,
    end_time: Optional[time] = None,
    exclude_booking_id: Optional[int] = None,
) -> dict:
    """Checks whether a Convention Hall is available on event_date and time slot."""
    if not hall.is_active:
        return {"available": False, "reason": "This hall is currently inactive."}

    if start_time and end_time and end_time <= start_time:
        return {"available": False, "reason": "Event end time must be after start time."}

    blocks = _active_blocks_qs().filter(
        business_category=hall.business_category,
        property=hall.property,
        start_date__lte=event_date,
        end_date__gte=event_date,
    ).filter(Q(hall=hall) | Q(hall__isnull=True))

    for blk in blocks:
        if _times_overlap(start_time, end_time, blk.start_time, blk.end_time):
            return {
                "available": False,
                "reason": f"Hall is blocked ({blk.get_block_type_display()}): {blk.reason or 'Unavailable'}",
            }

    bookings_qs = (
        _active_bookings_qs()
        .filter(
            business_category=hall.business_category,
            property=hall.property,
            event_date=event_date,
            resources__hall=hall,
        )
        .distinct()
    )
    if exclude_booking_id:
        bookings_qs = bookings_qs.exclude(id=exclude_booking_id)

    for bk in bookings_qs:
        if _times_overlap(start_time, end_time, bk.event_start_time, bk.event_end_time):
            return {
                "available": False,
                "reason": f"Hall already reserved ({bk.booking_code}) for overlapping hours.",
            }

    return {"available": True, "reason": "Available"}


def check_property_availability(
    business_category: BusinessCategory,
    property_obj: Property,
    event_date: Optional[date] = None,
    start_time: Optional[time] = None,
    end_time: Optional[time] = None,
    check_in_date: Optional[date] = None,
    check_out_date: Optional[date] = None,
    exclude_booking_id: Optional[int] = None,
) -> dict:
    """Checks property-level availability (blocks and unassigned bookings) when no specific hall/category is selected."""
    if not property_obj.is_active:
        return {"available": False, "reason": "This property is currently inactive."}

    if business_category.slug == BusinessCategory.SlugChoices.CONVENTION_HALL:
        if not event_date:
            return {"available": False, "reason": "Event date is required for a Convention Hall booking."}
        if start_time and end_time and end_time <= start_time:
            return {"available": False, "reason": "Event end time must be after start time."}

        blocks = _active_blocks_qs().filter(
            business_category=business_category,
            property=property_obj,
            start_date__lte=event_date,
            end_date__gte=event_date,
            hall__isnull=True,
        )
        for blk in blocks:
            if _times_overlap(start_time, end_time, blk.start_time, blk.end_time):
                return {
                    "available": False,
                    "reason": f"Date is blocked ({blk.get_block_type_display()}): {blk.reason or 'Unavailable'}",
                }

        unassigned_bookings = _active_bookings_qs().filter(
            business_category=business_category,
            property=property_obj,
            event_date=event_date,
            resources__isnull=True,
        )
        if exclude_booking_id:
            unassigned_bookings = unassigned_bookings.exclude(id=exclude_booking_id)

        for bk in unassigned_bookings:
            if _times_overlap(start_time, end_time, bk.event_start_time, bk.event_end_time):
                return {
                    "available": False,
                    "reason": f"Venue already reserved ({bk.booking_code}) for overlapping hours.",
                }

        return {"available": True, "reason": "Available for the selected date."}

    if not check_in_date or not check_out_date:
        return {"available": False, "reason": "Check-in and check-out dates are required."}
    if check_out_date <= check_in_date:
        return {"available": False, "reason": "Check-out date must be after check-in date."}

    blocks = _active_blocks_qs().filter(
        business_category=business_category,
        property=property_obj,
        start_date__lt=check_out_date,
        end_date__gte=check_in_date,
        hall__isnull=True,
        room_category__isnull=True,
        room__isnull=True,
    )
    for blk in blocks:
        return {
            "available": False,
            "reason": f"Dates are blocked ({blk.get_block_type_display()}): {blk.reason or 'Unavailable'}",
        }

    return {"available": True, "reason": "Available for the selected dates."}


def get_room_category_capacity(room_category: RoomCategory) -> int:
    individual_rooms = room_category.rooms.all()
    if individual_rooms.exists():
        return individual_rooms.filter(status=Room.Status.AVAILABLE).count()
    return room_category.total_rooms


def check_room_category_availability(
    room_category: RoomCategory,
    check_in_date: date,
    check_out_date: date,
    rooms_requested: int = 1,
    specific_room_ids: Optional[list] = None,
    exclude_booking_id: Optional[int] = None,
) -> dict:
    """Checks night-by-night availability for [check_in_date, check_out_date) without double booking."""
    if check_out_date <= check_in_date:
        return {"available": False, "available_rooms": 0, "reason": "Check-out must be after check-in."}

    if not room_category.is_active:
        return {"available": False, "available_rooms": 0, "reason": "Category is inactive."}

    total_capacity = get_room_category_capacity(room_category)
    if total_capacity <= 0:
        return {"available": False, "available_rooms": 0, "reason": "No rooms available in this category."}

    overlapping_resources = (
        BookingResource.objects.filter(
            booking__in=_active_bookings_qs(),
            booking__check_in_date__lt=check_out_date,
            booking__check_out_date__gt=check_in_date,
        )
        .filter(Q(room_category=room_category) | Q(room__room_category=room_category))
        .select_related("booking", "room")
    )

    if exclude_booking_id:
        overlapping_resources = overlapping_resources.exclude(booking_id=exclude_booking_id)

    overlapping_blocks = _active_blocks_qs().filter(
        business_category=room_category.business_category,
        property=room_category.property,
        start_date__lt=check_out_date,
        end_date__gte=check_in_date,
    ).filter(
        Q(room_category=room_category)
        | Q(room__room_category=room_category)
        | Q(room_category__isnull=True, room__isnull=True)
    )

    if specific_room_ids:
        taken_room_ids = list(
            overlapping_resources.filter(room_id__in=specific_room_ids).values_list("room_id", flat=True)
        )
        if taken_room_ids:
            taken_nums = ", ".join(
                Room.objects.filter(id__in=taken_room_ids)
                .order_by("room_number")
                .values_list("room_number", flat=True)
            )
            return {
                "available": False,
                "available_rooms": 0,
                "reason": f"Room(s) {taken_nums} already booked for those dates.",
            }
        blocked_rooms = overlapping_blocks.filter(room_id__in=specific_room_ids)
        if blocked_rooms.exists():
            return {
                "available": False,
                "available_rooms": 0,
                "reason": "One or more selected rooms are blocked or under maintenance for those dates.",
            }
        maintenance_rooms = Room.objects.filter(
            id__in=specific_room_ids
        ).exclude(status=Room.Status.AVAILABLE)
        if maintenance_rooms.exists():
            return {
                "available": False,
                "available_rooms": 0,
                "reason": "One or more selected rooms are under maintenance or inactive.",
            }

    min_available = total_capacity
    cur = check_in_date
    while cur < check_out_date:
        booked_tonight = sum(
            res.quantity
            for res in overlapping_resources
            if res.booking.check_in_date <= cur < res.booking.check_out_date
        )
        blocked_tonight = 0
        for blk in overlapping_blocks:
            # AvailabilityBlock is inclusive of start_date..end_date
            if blk.start_date <= cur <= blk.end_date:
                if blk.room_category_id is None and blk.room_id is None:
                    blocked_tonight = total_capacity
                    break
                blocked_tonight += blk.quantity_blocked

        avail_tonight = max(0, total_capacity - booked_tonight - blocked_tonight)
        if avail_tonight < min_available:
            min_available = avail_tonight
        cur += timedelta(days=1)

    if min_available < rooms_requested:
        return {
            "available": False,
            "available_rooms": min_available,
            "reason": f"Only {min_available} room(s) available for the selected dates.",
        }

    return {
        "available": True,
        "available_rooms": min_available,
        "reason": f"{min_available} room(s) available.",
    }


@transaction.atomic
def validate_and_lock_booking_resources(
    business_category: BusinessCategory,
    property_obj,
    resources_payload: list,
    event_date: Optional[date] = None,
    event_start_time: Optional[time] = None,
    event_end_time: Optional[time] = None,
    check_in_date: Optional[date] = None,
    check_out_date: Optional[date] = None,
    exclude_booking_id: Optional[int] = None,
):
    """Locks target inventory rows inside transaction.atomic() and validates availability."""
    if business_category.slug == BusinessCategory.SlugChoices.CONVENTION_HALL:
        if not event_date:
            raise ValidationError("Event date is required for a Convention Hall booking.")
        if event_start_time and event_end_time and event_end_time <= event_start_time:
            raise ValidationError("Event end time must be after start time.")
    else:
        if not check_in_date or not check_out_date:
            raise ValidationError("Check-in and check-out dates are required.")
        if check_out_date <= check_in_date:
            raise ValidationError("Check-out date must be after check-in date.")

    if not resources_payload:
        try:
            locked_prop = Property.objects.select_for_update().get(id=property_obj.id)
        except Property.DoesNotExist:
            raise ValidationError("Selected property does not exist.")
        res = check_property_availability(
            business_category=business_category,
            property_obj=locked_prop,
            event_date=event_date,
            start_time=event_start_time,
            end_time=event_end_time,
            check_in_date=check_in_date,
            check_out_date=check_out_date,
            exclude_booking_id=exclude_booking_id,
        )
        if not res["available"]:
            raise ValidationError(res["reason"])
        return

    cat_requests = {}
    seen_room_ids = set()

    for item in resources_payload:
        hall_id = item.get("hall")
        room_cat_id = item.get("room_category")
        room_id = item.get("room")
        qty = int(item.get("quantity") or 1)

        if hall_id:
            try:
                hall = Hall.objects.select_for_update().get(id=hall_id, property=property_obj)
            except Hall.DoesNotExist:
                raise ValidationError("Selected hall does not belong to this property.")
            res = check_hall_availability(
                hall,
                event_date=event_date,
                start_time=event_start_time,
                end_time=event_end_time,
                exclude_booking_id=exclude_booking_id,
            )
            if not res["available"]:
                raise ValidationError(res["reason"])

        if room_id:
            if room_id in seen_room_ids:
                raise ValidationError("Duplicate room selected in booking.")
            seen_room_ids.add(room_id)
            try:
                room = Room.objects.select_for_update().select_related("room_category").get(
                    id=room_id, property=property_obj
                )
            except Room.DoesNotExist:
                raise ValidationError("Selected room does not belong to this property.")
            target_cat_id = room_cat_id or room.room_category_id
            if room.room_category_id != target_cat_id:
                raise ValidationError(f"Room {room.room_number} does not belong to the selected category.")
            entry = cat_requests.setdefault(target_cat_id, {"qty": 0, "room_ids": []})
            entry["qty"] += qty
            entry["room_ids"].append(room.id)
        elif room_cat_id:
            entry = cat_requests.setdefault(room_cat_id, {"qty": 0, "room_ids": []})
            entry["qty"] += qty

    for cat_id, req in cat_requests.items():
        try:
            room_cat = RoomCategory.objects.select_for_update().get(
                id=cat_id, property=property_obj
            )
        except RoomCategory.DoesNotExist:
            raise ValidationError("Selected room category does not belong to this property.")
        res = check_room_category_availability(
            room_cat,
            check_in_date=check_in_date,
            check_out_date=check_out_date,
            rooms_requested=req["qty"],
            specific_room_ids=req["room_ids"] or None,
            exclude_booking_id=exclude_booking_id,
        )
        if not res["available"]:
            raise ValidationError(res["reason"])


def build_calendar_range(
    start_date: date,
    end_date: date,
    bookings_qs,
    blocks_qs,
) -> list:
    """Builds day-by-day status colors & booking lists for Monthly/Weekly/Daily calendar views."""
    bookings = list(
        bookings_qs.select_related(
            "business_category", "property", "customer"
        ).prefetch_related("resources__hall", "resources__room_category", "resources__room", "payments")
    )
    blocks = list(
        blocks_qs.select_related("business_category", "property", "hall", "room_category", "room")
    )

    days = []
    cur = start_date
    while cur <= end_date:
        day_bookings = []
        for bk in bookings:
            if bk.event_date == cur:
                day_bookings.append(bk)
            elif bk.check_in_date and bk.check_out_date:
                # Check-out date is not an occupied night
                if bk.check_in_date <= cur < bk.check_out_date:
                    day_bookings.append(bk)

        day_blocks = [
            blk for blk in blocks if blk.start_date <= cur <= blk.end_date
        ]

        # Color priority:
        # GREY = Blocked / Maintenance (if any active block and no confirmed/completed override)
        # YELLOW = Temporary hold / Pending
        # RED = Confirmed / Partially Paid / Fully Paid
        # BLUE = Completed
        # GREEN = Available
        color = "GREEN"
        status_label = "Available"

        has_confirmed = any(
            bk.status in (Booking.Status.CONFIRMED, Booking.Status.PARTIALLY_PAID, Booking.Status.FULLY_PAID)
            and not bk.is_temporary_hold
            for bk in day_bookings
        )
        has_hold = any(bk.is_temporary_hold for bk in day_bookings) or any(
            blk.block_type == AvailabilityBlock.BlockType.TEMPORARY_HOLD for blk in day_blocks
        )
        has_completed = any(bk.status == Booking.Status.COMPLETED for bk in day_bookings)
        has_block = any(
            blk.block_type in (AvailabilityBlock.BlockType.BLOCKED, AvailabilityBlock.BlockType.MAINTENANCE)
            for blk in day_blocks
        )

        if has_confirmed:
            color = "RED"
            status_label = "Booked"
        elif has_hold:
            color = "YELLOW"
            status_label = "Pending / Hold"
        elif has_block:
            color = "GREY"
            status_label = "Blocked / Maintenance"
        elif has_completed:
            color = "BLUE"
            status_label = "Completed"

        days.append(
            {
                "date": cur.isoformat(),
                "color": color,
                "status_label": status_label,
                "bookings_count": len(day_bookings),
                "blocks_count": len(day_blocks),
                "bookings": [
                    {
                        "id": bk.id,
                        "booking_code": bk.booking_code,
                        "business_slug": bk.business_category.slug,
                        "business_name": bk.business_category.name,
                        "property_id": bk.property_id,
                        "property_name": bk.property.name,
                        "customer_id": bk.customer_id,
                        "customer_name": bk.customer.full_name,
                        "customer_phone": bk.customer.phone,
                        "status": bk.status,
                        "is_temporary_hold": bk.is_temporary_hold,
                        "event_date": bk.event_date,
                        "event_start_time": bk.event_start_time,
                        "event_end_time": bk.event_end_time,
                        "check_in_date": bk.check_in_date,
                        "check_out_date": bk.check_out_date,
                        "rooms_count": bk.rooms_count,
                        "expected_guests": bk.expected_guests,
                        "total_amount": str(bk.total_amount),
                        "total_paid": str(bk.total_paid),
                        "remaining_balance": str(bk.remaining_balance),
                        "resource_names": [
                            str(r.hall.name if r.hall else r.room.room_number if r.room else r.room_category.name if r.room_category else "Facility")
                            for r in bk.resources.all()
                        ],
                    }
                    for bk in day_bookings
                ],
                "blocks": [
                    {
                        "id": blk.id,
                        "block_type": blk.block_type,
                        "business_name": blk.business_category.name,
                        "property_name": blk.property.name,
                        "reason": blk.reason,
                        "start_date": blk.start_date,
                        "end_date": blk.end_date,
                        "start_time": blk.start_time,
                        "end_time": blk.end_time,
                    }
                    for blk in day_blocks
                ],
            }
        )
        cur += timedelta(days=1)

    return days
