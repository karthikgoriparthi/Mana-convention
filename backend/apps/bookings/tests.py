from datetime import date, time
from decimal import Decimal
from django.core.exceptions import ValidationError
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.bookings.models import AvailabilityBlock, Booking, BookingResource
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.customers.models import Customer
from apps.inquiries.models import Inquiry
from apps.payments.models import Payment
from apps.properties.models import Property, PropertyBusiness


class HospitalityPlatformTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.conv = BusinessCategory.objects.create(
            slug="convention-hall", name="Convention Hall", display_order=1
        )
        self.resort = BusinessCategory.objects.create(
            slug="resort", name="Resort", display_order=2
        )
        self.rooms = BusinessCategory.objects.create(
            slug="rooms", name="Rooms / Accommodation", display_order=3
        )
        self.prop_a = Property.objects.create(
            name="Property A",
            slug="property-a",
            address="100 Main St",
            city="Bengaluru",
            phone="9876543210",
            email="a@example.com",
        )
        for b in (self.conv, self.resort, self.rooms):
            PropertyBusiness.objects.create(property=self.prop_a, business_category=b)

        self.hall = Hall.objects.create(
            business_category=self.conv,
            property=self.prop_a,
            name="Royal Hall",
            slug="royal-hall",
            capacity=500,
            base_price=Decimal("100000.00"),
        )
        self.room_cat = RoomCategory.objects.create(
            business_category=self.rooms,
            property=self.prop_a,
            name="Deluxe Room",
            slug="deluxe-room",
            base_price_per_night=Decimal("5000.00"),
            total_rooms=3,
        )
        self.superadmin = User.objects.create_user(
            username="sa",
            password="Password@123",
            role=User.Role.SUPER_ADMIN,
            is_superuser=True,
            is_staff=True,
            can_record_payments=True,
        )
        self.rooms_staff = User.objects.create_user(
            username="roomsstaff",
            password="Password@123",
            role=User.Role.STAFF,
            can_record_payments=False,
        )
        self.rooms_staff.assigned_businesses.add(self.rooms)

    def test_public_inquiry_does_not_confirm_booking_and_deduplicates_customer(self):
        payload = {
            "business_category": self.conv.id,
            "property": self.prop_a.id,
            "hall": self.hall.id,
            "customer_name": "Riya Sharma",
            "phone": "+91 99887 76655",
            "email": "riya@example.com",
            "event_type": "Wedding",
            "event_date": "2027-02-14",
            "event_start_time": "10:00",
            "event_end_time": "16:00",
            "expected_guests": 400,
        }
        r1 = self.client.post("/api/inquiries/", payload, format="json")
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Inquiry.objects.count(), 1)
        self.assertEqual(Inquiry.objects.first().status, Inquiry.Status.NEW)
        self.assertEqual(Booking.objects.count(), 0)

        # Second inquiry with same phone reuses customer
        payload2 = {**payload, "event_date": "2027-02-20"}
        r2 = self.client.post("/api/inquiries/", payload2, format="json")
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Customer.objects.count(), 1)

    def test_hall_time_slot_and_business_independence(self):
        self.client.force_authenticate(user=self.superadmin)
        booking_payload = {
            "business_category": self.conv.id,
            "property": self.prop_a.id,
            "customer_name": "Karan Patel",
            "customer_phone": "9000011111",
            "event_type": "Conference",
            "event_date": "2027-03-10",
            "event_start_time": "09:00",
            "event_end_time": "13:00",
            "total_amount": "100000.00",
            "resources": [{"hall": self.hall.id, "quantity": 1, "unit_price": "100000.00"}],
        }
        res1 = self.client.post("/api/admin/bookings/", booking_payload, format="json")
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)

        # Overlapping afternoon slot fails
        overlap = {**booking_payload, "event_start_time": "12:00", "event_end_time": "15:00"}
        res_overlap = self.client.post("/api/admin/bookings/", overlap, format="json")
        self.assertEqual(res_overlap.status_code, status.HTTP_400_BAD_REQUEST)

        # Non-overlapping evening slot succeeds
        evening = {**booking_payload, "event_start_time": "16:00", "event_end_time": "22:00"}
        res_evening = self.client.post("/api/admin/bookings/", evening, format="json")
        self.assertEqual(res_evening.status_code, status.HTTP_201_CREATED)

        # Convention hall booking does NOT block Rooms on the same date
        avail = self.client.get(
            f"/api/availability/?room_category={self.room_cat.id}&check_in_date=2027-03-10&check_out_date=2027-03-12&rooms_required=2"
        )
        self.assertEqual(avail.status_code, status.HTTP_200_OK)
        self.assertTrue(avail.data["available"])
        self.assertEqual(avail.data["available_rooms"], 3)

    def test_rooms_checkout_day_not_blocked_and_partial_inventory(self):
        self.client.force_authenticate(user=self.superadmin)
        # Book 2 of 3 rooms from Apr 10 to Apr 12
        r1 = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Guest One",
                "customer_phone": "9111111111",
                "check_in_date": "2027-04-10",
                "check_out_date": "2027-04-12",
                "rooms_count": 2,
                "total_amount": "20000.00",
                "resources": [{"room_category": self.room_cat.id, "quantity": 2, "unit_price": "5000.00"}],
            },
            format="json",
        )
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)

        # Book remaining 1 room for overlapping night Apr 11 - Apr 13 -> allowed!
        r2 = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Guest Two",
                "customer_phone": "9222222222",
                "check_in_date": "2027-04-11",
                "check_out_date": "2027-04-13",
                "rooms_count": 1,
                "total_amount": "10000.00",
                "resources": [{"room_category": self.room_cat.id, "quantity": 1, "unit_price": "5000.00"}],
            },
            format="json",
        )
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)

        # Booking 1 more room on Apr 11 - Apr 12 fails (3/3 occupied)
        r3 = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Guest Three",
                "customer_phone": "9333333333",
                "check_in_date": "2027-04-11",
                "check_out_date": "2027-04-12",
                "rooms_count": 1,
                "total_amount": "5000.00",
                "resources": [{"room_category": self.room_cat.id, "quantity": 1, "unit_price": "5000.00"}],
            },
            format="json",
        )
        self.assertEqual(r3.status_code, status.HTTP_400_BAD_REQUEST)

        # Check-out date Apr 12 for Guest One is NOT occupied, so 2 rooms are available Apr 12 - Apr 13!
        avail = self.client.get(
            f"/api/availability/?room_category={self.room_cat.id}&check_in_date=2027-04-12&check_out_date=2027-04-13&rooms_required=2"
        )
        self.assertTrue(avail.data["available"])
        self.assertEqual(avail.data["available_rooms"], 2)

    def test_payment_business_isolation_partial_payments_and_rbac(self):
        customer = Customer.objects.create(full_name="Amit Verma", phone="9444444444")
        booking = Booking.objects.create(
            business_category=self.conv,
            property=self.prop_a,
            customer=customer,
            event_date=date(2027, 5, 1),
            total_amount=Decimal("100000.00"),
        )

        # Cross-business payment rejected at model validation level
        wrong_pay = Payment(
            booking=booking,
            business_category=self.rooms,
            amount=Decimal("20000.00"),
            payment_method=Payment.Method.UPI,
        )
        with self.assertRaises(ValidationError):
            wrong_pay.save()

        # Staff without payment permission cannot record payment
        self.client.force_authenticate(user=self.rooms_staff)
        res_forbidden = self.client.post(
            "/api/admin/payments/",
            {"booking": booking.id, "amount": "20000.00", "payment_method": "UPI"},
            format="json",
        )
        self.assertEqual(res_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Super Admin records multiple partial payments: 20k + 10k + 30k = 60k, remaining 40k
        self.client.force_authenticate(user=self.superadmin)
        for amt, method in [("20000.00", "UPI"), ("10000.00", "CASH"), ("30000.00", "BANK_TRANSFER")]:
            r = self.client.post(
                "/api/admin/payments/",
                {"booking": booking.id, "amount": amt, "payment_method": method, "status": "SUCCESSFUL"},
                format="json",
            )
            self.assertEqual(r.status_code, status.HTTP_201_CREATED)

        booking.refresh_from_db()
        self.assertEqual(booking.total_paid, Decimal("60000.00"))
        self.assertEqual(booking.remaining_balance, Decimal("40000.00"))
        self.assertEqual(booking.status, Booking.Status.PARTIALLY_PAID)

        # Overpayment (50k when 40k remains) is rejected
        r_over = self.client.post(
            "/api/admin/payments/",
            {"booking": booking.id, "amount": "50000.00", "payment_method": "CASH"},
            format="json",
        )
        self.assertEqual(r_over.status_code, status.HTTP_400_BAD_REQUEST)

        # Final 40k moves status to FULLY_PAID
        r_final = self.client.post(
            "/api/admin/payments/",
            {"booking": booking.id, "amount": "40000.00", "payment_method": "CARD"},
            format="json",
        )
        self.assertEqual(r_final.status_code, status.HTTP_201_CREATED)
        booking.refresh_from_db()
        self.assertEqual(booking.status, Booking.Status.FULLY_PAID)

        # Separate payment summary keeps Convention Hall isolated from Rooms
        summary = self.client.get("/api/admin/payments/summary/")
        self.assertEqual(summary.status_code, status.HTTP_200_OK)
        self.assertEqual(summary.data["businesses"]["convention-hall"]["payments_received"], "100000.00")
        self.assertEqual(summary.data["businesses"]["rooms"]["payments_received"], "0.00")

    def test_inquiry_conversion_and_calendar_view(self):
        # Create inquiry publicly
        r_inq = self.client.post(
            "/api/inquiries/",
            {
                "business_category": self.conv.id,
                "property": self.prop_a.id,
                "hall": self.hall.id,
                "customer_name": "Neha Kapoor",
                "phone": "9555555555",
                "event_type": "Reception",
                "event_date": "2027-06-15",
                "event_start_time": "18:00",
                "event_end_time": "23:00",
                "expected_guests": 300,
            },
            format="json",
        )
        self.assertEqual(r_inq.status_code, status.HTTP_201_CREATED)
        inq_id = r_inq.data["id"]

        # Convert inquiry as Super Admin
        self.client.force_authenticate(user=self.superadmin)
        r_conv = self.client.post(
            f"/api/admin/inquiries/{inq_id}/convert/",
            {"total_amount": "125000.00"},
            format="json",
        )
        self.assertEqual(r_conv.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r_conv.data["status"], "CONFIRMED")

        # Calendar endpoint returns RED on 2027-06-15 for convention-hall
        cal = self.client.get(
            "/api/admin/calendar/?start_date=2027-06-01&end_date=2027-06-30&business=convention-hall"
        )
        self.assertEqual(cal.status_code, status.HTTP_200_OK)
        day_15 = next(d for d in cal.data["days"] if d["date"] == "2027-06-15")
        self.assertEqual(day_15["color"], "RED")
        self.assertEqual(day_15["bookings_count"], 1)
        self.assertEqual(day_15["bookings"][0]["customer_name"], "Neha Kapoor")

    def test_public_property_details_endpoint(self):
        res = self.client.get(f"/api/properties/{self.prop_a.slug}/details/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["property"]["slug"], self.prop_a.slug)
        self.assertEqual(len(res.data["halls"]), 1)
        self.assertEqual(len(res.data["room_categories"]), 1)

    def test_multipart_property_create_defaults_is_active_and_booking_empty_times(self):
        self.client.force_authenticate(user=self.superadmin)
        # Multipart creation without explicit is_active must default to is_active=True
        r_prop = self.client.post(
            "/api/admin/properties/",
            {
                "name": "MANA Kutira",
                "slug": "mana-kutira",
                "address": "Port Rd",
                "city": "Machilipatnam",
                "phone": "9885147471",
                "email": "manakutira@example.com",
                "business_ids": f"[{self.rooms.id}]",
            },
            format="multipart",
        )
        self.assertEqual(r_prop.status_code, status.HTTP_201_CREATED)
        self.assertTrue(r_prop.data["is_active"])

        # Public properties immediately includes it
        r_pub = self.client.get("/api/properties/")
        self.assertTrue(any(p["slug"] == "mana-kutira" for p in r_pub.data))

        # Direct booking with empty optional time strings succeeds
        r_bk = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.conv.id,
                "property": self.prop_a.id,
                "customer_name": "Suresh",
                "customer_phone": "9777777777",
                "event_type": "Reception",
                "event_date": "2027-08-10",
                "event_start_time": "",
                "event_end_time": "",
                "total_amount": "50000.00",
                "resources": [],
            },
            format="json",
        )
        self.assertEqual(r_bk.status_code, status.HTTP_201_CREATED)

    def test_property_level_availability_inquiry_and_booking_without_halls_or_categories(self):
        prop_plain = Property.objects.create(
            name="Plain Property",
            slug="plain-property",
            address="1 Road",
            city="Machilipatnam",
            phone="9885147471",
            email="plain@example.com",
        )
        for biz in (self.conv, self.resort, self.rooms):
            PropertyBusiness.objects.create(property=prop_plain, business_category=biz)

        # Public availability works for all 3 businesses even when no halls/room_categories exist
        av_conv = self.client.get(
            f"/api/availability/?business=convention-hall&property={prop_plain.id}&event_date=2027-09-10"
        )
        self.assertEqual(av_conv.status_code, status.HTTP_200_OK)
        self.assertTrue(av_conv.data["available"])

        av_resort = self.client.get(
            f"/api/availability/?business=resort&property={prop_plain.id}&check_in_date=2027-09-10&check_out_date=2027-09-12"
        )
        self.assertEqual(av_resort.status_code, status.HTTP_200_OK)
        self.assertTrue(av_resort.data["available"])

        av_rooms = self.client.get(
            f"/api/availability/?business=rooms&property={prop_plain.id}&check_in_date=2027-09-10&check_out_date=2027-09-12"
        )
        self.assertEqual(av_rooms.status_code, status.HTTP_200_OK)
        self.assertTrue(av_rooms.data["available"])

        # Public inquiry with empty strings for optional fields succeeds and converts without hall/room_category
        self.client.force_authenticate(user=self.superadmin)
        for biz, extra in [
            (
                self.conv,
                {
                    "hall": "",
                    "event_type": "Wedding",
                    "event_date": "2027-09-10",
                    "event_start_time": "",
                    "event_end_time": "",
                },
            ),
            (
                self.resort,
                {
                    "room_category": "",
                    "check_in_date": "2027-09-10",
                    "check_out_date": "2027-09-12",
                },
            ),
            (
                self.rooms,
                {
                    "room_category": "",
                    "check_in_date": "2027-09-10",
                    "check_out_date": "2027-09-12",
                },
            ),
        ]:
            inq = self.client.post(
                "/api/inquiries/",
                {
                    "business_category": biz.id,
                    "property": prop_plain.id,
                    "customer_name": "Guest",
                    "phone": "9888877777",
                    "email": "",
                    **extra,
                },
                format="json",
            )
            self.assertEqual(inq.status_code, status.HTTP_201_CREATED)
            conv_res = self.client.post(
                f"/api/admin/inquiries/{inq.data['id']}/convert/",
                {"total_amount": "", "is_temporary_hold": False},
                format="json",
            )
            self.assertEqual(conv_res.status_code, status.HTTP_201_CREATED)

        # Unassigned convention hall booking on same date/property is blocked (prevents double booking)
        dup_conv = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.conv.id,
                "property": prop_plain.id,
                "customer_name": "Dup Guest",
                "customer_phone": "9666655555",
                "event_type": "Gala",
                "event_date": "2027-09-10",
                "total_amount": "40000.00",
                "resources": [],
            },
            format="json",
        )
        self.assertEqual(dup_conv.status_code, status.HTTP_400_BAD_REQUEST)

        # AvailabilityBlock blocks resort/rooms property-level booking and availability
        AvailabilityBlock.objects.create(
            business_category=self.resort,
            property=prop_plain,
            block_type=AvailabilityBlock.BlockType.MAINTENANCE,
            start_date=date(2027, 10, 1),
            end_date=date(2027, 10, 5),
            reason="Pool maintenance",
        )
        av_blocked = self.client.get(
            f"/api/availability/?business=resort&property={prop_plain.id}&check_in_date=2027-10-02&check_out_date=2027-10-04"
        )
        self.assertFalse(av_blocked.data["available"])
        bk_blocked = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.resort.id,
                "property": prop_plain.id,
                "customer_name": "Blocked Guest",
                "customer_phone": "9555544444",
                "check_in_date": "2027-10-02",
                "check_out_date": "2027-10-04",
                "total_amount": "15000.00",
                "resources": [],
            },
            format="json",
        )
        self.assertEqual(bk_blocked.status_code, status.HTTP_400_BAD_REQUEST)

    def test_booking_update_status_and_mismatched_resource_returns_400(self):
        prop_b = Property.objects.create(
            name="Property B",
            slug="property-b",
            address="200 Side St",
            city="Vijayawada",
            phone="9876500000",
            email="b@example.com",
        )
        self.client.force_authenticate(user=self.superadmin)

        # Hall from prop_a passed with prop_b returns 400 (not 500)
        bad_res = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.conv.id,
                "property": prop_b.id,
                "customer_name": "Mismatch",
                "customer_phone": "9123456789",
                "event_date": "2027-11-01",
                "total_amount": "20000.00",
                "resources": [{"hall": self.hall.id, "quantity": 1, "unit_price": "20000.00"}],
            },
            format="json",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Updating booking status to COMPLETED & editing total_amount works even if category becomes inactive
        bk = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Stay Guest",
                "customer_phone": "9234567890",
                "check_in_date": "2027-11-05",
                "check_out_date": "2027-11-07",
                "rooms_count": 1,
                "total_amount": "10000.00",
                "resources": [{"room_category": self.room_cat.id, "quantity": 1, "unit_price": "5000.00"}],
            },
            format="json",
        )
        self.assertEqual(bk.status_code, status.HTTP_201_CREATED)
        bk_id = bk.data["id"]

        self.room_cat.is_active = False
        self.room_cat.save()

        patch_res = self.client.patch(
            f"/api/admin/bookings/{bk_id}/",
            {"status": "COMPLETED", "special_instructions": "Checked out smoothly"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["status"], "COMPLETED")

    def test_individual_room_selection_availability_inquiry_and_booking(self):
        r101 = Room.objects.create(
            room_category=self.room_cat, property=self.prop_a, room_number="101"
        )
        r102 = Room.objects.create(
            room_category=self.room_cat, property=self.prop_a, room_number="102"
        )
        r103 = Room.objects.create(
            room_category=self.room_cat, property=self.prop_a, room_number="103"
        )

        # Public /api/rooms/ lists available individual rooms
        pub_rooms = self.client.get(f"/api/rooms/?property={self.prop_a.id}")
        self.assertEqual(pub_rooms.status_code, status.HTTP_200_OK)
        self.assertEqual([r["room_number"] for r in pub_rooms.data], ["101", "102", "103"])

        # Submit inquiry selecting rooms 101 and 102
        inq = self.client.post(
            "/api/inquiries/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "rooms": [r101.id, r102.id],
                "customer_name": "Multi Room Guest",
                "phone": "9888812345",
                "check_in_date": "2027-12-10",
                "check_out_date": "2027-12-12",
                "adults": 4,
            },
            format="json",
        )
        self.assertEqual(inq.status_code, status.HTTP_201_CREATED)

        # Convert inquiry to booking for 101 & 102 (2 nights * 2 rooms * 5000 = 20000)
        self.client.force_authenticate(user=self.superadmin)
        conv = self.client.post(
            f"/api/admin/inquiries/{inq.data['id']}/convert/",
            {},
            format="json",
        )
        self.assertEqual(conv.status_code, status.HTTP_201_CREATED)
        self.assertEqual(conv.data["total_amount"], "20000.00")
        self.assertEqual(conv.data["rooms_count"], 2)

        # Availability check for room 101 shows booked, while room 103 shows available
        av_taken = self.client.get(
            f"/api/availability/?business=rooms&property={self.prop_a.id}&rooms={r101.id}&check_in_date=2027-12-11&check_out_date=2027-12-13"
        )
        self.assertFalse(av_taken.data["available"])
        self.assertIn("101", av_taken.data["reason"])

        av_free = self.client.get(
            f"/api/availability/?business=rooms&property={self.prop_a.id}&rooms={r103.id}&check_in_date=2027-12-11&check_out_date=2027-12-13"
        )
        self.assertTrue(av_free.data["available"])

        # Direct booking on already booked room 102 fails; room 103 succeeds
        fail_bk = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Overlap Room",
                "customer_phone": "9777712345",
                "check_in_date": "2027-12-11",
                "check_out_date": "2027-12-13",
                "rooms_count": 1,
                "total_amount": "10000.00",
                "resources": [{"room": r102.id, "room_category": self.room_cat.id, "quantity": 1}],
            },
            format="json",
        )
        self.assertEqual(fail_bk.status_code, status.HTTP_400_BAD_REQUEST)

        ok_bk = self.client.post(
            "/api/admin/bookings/",
            {
                "business_category": self.rooms.id,
                "property": self.prop_a.id,
                "customer_name": "Free Room",
                "customer_phone": "9666612345",
                "check_in_date": "2027-12-11",
                "check_out_date": "2027-12-13",
                "rooms_count": 1,
                "total_amount": "10000.00",
                "resources": [{"room": r103.id, "room_category": self.room_cat.id, "quantity": 1}],
            },
            format="json",
        )
        self.assertEqual(ok_bk.status_code, status.HTTP_201_CREATED)
