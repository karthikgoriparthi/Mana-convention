from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import User
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.content.models import Amenity, Testimonial, WebsiteContent
from apps.properties.models import Facility, Property, PropertyBusiness


class Command(BaseCommand):
    help = "Seeds initial BusinessCategory, WebsiteContent, and optional demo hospitality data."

    def add_arguments(self, parser):
        parser.add_argument(
            "--demo",
            action="store_true",
            help="Also seed sample properties, halls, rooms, facilities, testimonials, and a demo admin user.",
        )
        parser.add_argument(
            "--if-no-users",
            action="store_true",
            help="Seed demo data and initial superadmin only when no users exist in the database.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        conv, _ = BusinessCategory.objects.get_or_create(
            slug=BusinessCategory.SlugChoices.CONVENTION_HALL,
            defaults={
                "name": "Convention Hall",
                "tagline": "Grand Venues for Weddings, Galas & Executive Summits",
                "description": (
                    "Architecturally distinguished banquet and convention spaces equipped with "
                    "state-of-the-art acoustics, bespoke staging, and curated hospitality."
                ),
                "display_order": 1,
            },
        )
        resort, _ = BusinessCategory.objects.get_or_create(
            slug=BusinessCategory.SlugChoices.RESORT,
            defaults={
                "name": "Resort",
                "tagline": "Serene Luxury Retreats, Poolside Dining & Curated Recreation",
                "description": (
                    "Escape into tranquil landscaped grounds featuring infinity swimming pools, "
                    "signature fine dining, private event lawns, and luxury resort villas."
                ),
                "display_order": 2,
            },
        )
        rooms, _ = BusinessCategory.objects.get_or_create(
            slug=BusinessCategory.SlugChoices.ROOMS,
            defaults={
                "name": "Rooms / Accommodation",
                "tagline": "Refined Suites & Business Accommodations Across Prime Locations",
                "description": (
                    "Thoughtfully appointed rooms and suites crafted for restorative comfort, "
                    "featuring artisanal furnishings and seamless concierge service."
                ),
                "display_order": 3,
            },
        )

        if not WebsiteContent.objects.exists():
            WebsiteContent.objects.create(
                brand_name="MANA",
                brand_tagline="Timeless Elegance Across Celebrations, Retreats & Stays",
                currency_symbol="₹",
                currency_code="INR",
                why_choose_us=[
                    "Dedicated management for Convention Hall, Resort & Rooms",
                    "Multi-property locations tailored for weddings, retreats & corporate stays",
                    "Transparent inquiry workflow, verified availability & attentive personal care",
                    "Bespoke facilities including pools, fine dining, valet & event production",
                ],
            )

        run_demo = options["demo"] or (
            options["if_no_users"] and not User.objects.exists()
        )
        if not run_demo:
            self.stdout.write(
                self.style.SUCCESS("Seeded core business categories and website content.")
            )
            return

        if not User.objects.filter(username="superadmin").exists():
            sa = User(
                username="superadmin",
                email="admin@yourbusiness.com",
                first_name="Executive",
                last_name="Administrator",
                role=User.Role.SUPER_ADMIN,
                is_staff=True,
                is_superuser=True,
                can_record_payments=True,
                can_manage_inquiries=True,
                can_manage_content=True,
            )
            sa.set_password("Admin@12345")
            sa.save()

        prop_a, _ = Property.objects.get_or_create(
            slug="grand-heritage-estate",
            defaults={
                "name": "Grand Heritage Estate",
                "address": "100 Grand Heritage Boulevard, Lakeview District",
                "city": "Bengaluru",
                "state": "Karnataka",
                "postal_code": "560001",
                "country": "India",
                "phone": "+91 98765 43210",
                "email": "estate@yourbusiness.com",
                "description": "Our flagship multi-experience destination housing our Grand Convention Hall, Luxury Resort, and Signature Suites.",
                "google_maps_link": "https://maps.google.com/?q=Bengaluru",
            },
        )
        prop_b, _ = Property.objects.get_or_create(
            slug="city-center-residences",
            defaults={
                "name": "City Center Residences",
                "address": "42 Executive Avenue, Business Park",
                "city": "Hyderabad",
                "state": "Telangana",
                "postal_code": "500081",
                "country": "India",
                "phone": "+91 98765 11223",
                "email": "residences@yourbusiness.com",
                "description": "Boutique urban accommodations crafted for business travelers and extended city stays.",
                "google_maps_link": "https://maps.google.com/?q=Hyderabad",
            },
        )

        for biz in (conv, resort, rooms):
            PropertyBusiness.objects.get_or_create(
                property=prop_a,
                business_category=biz,
                defaults={"pricing_summary": f"Contact for bespoke {biz.name} packages"},
            )
        PropertyBusiness.objects.get_or_create(
            property=prop_b,
            business_category=rooms,
            defaults={"pricing_summary": "Starting from ₹4,500 / night"},
        )

        Hall.objects.get_or_create(
            property=prop_a,
            slug="sovereign-grand-ballroom",
            defaults={
                "business_category": conv,
                "name": "Sovereign Grand Ballroom",
                "description": "Pillarless royal banquet hall with crystal chandeliers, bridal suite, and full audiovisual rigging.",
                "capacity": 800,
                "area_sqft": 12500,
                "event_types": [
                    "Wedding",
                    "Reception",
                    "Corporate Summit",
                    "Gala Dinner",
                    "Exhibition",
                ],
                "base_price": Decimal("150000.00"),
                "pricing_unit": Hall.PricingUnit.PER_EVENT,
                "facilities_summary": "Central AC, 400-Car Valet Parking, Bridal Suite, Catering Kitchen, Stage & Dolby Sound",
            },
        )
        Hall.objects.get_or_create(
            property=prop_a,
            slug="amber-courtyard-pavilion",
            defaults={
                "business_category": conv,
                "name": "Amber Courtyard Pavilion",
                "description": "Elegant mid-size hall opening onto landscaped terraces for engagements, conferences, and milestone dinners.",
                "capacity": 300,
                "area_sqft": 5400,
                "event_types": [
                    "Engagement",
                    "Corporate Seminar",
                    "Birthday Gala",
                    "Sangeet",
                ],
                "base_price": Decimal("75000.00"),
                "pricing_unit": Hall.PricingUnit.PER_EVENT,
                "facilities_summary": "Terrace Access, LED Wall, VIP Lounge, Dedicated Dining Area",
            },
        )

        resort_facilities = [
            (
                "Infinity Horizon Pool",
                Facility.CategoryTag.POOL,
                "Temperature-controlled pool with poolside cabanas.",
                "Waves",
            ),
            (
                "The Saffron Verandah Restaurant",
                Facility.CategoryTag.RESTAURANT,
                "All-day artisanal dining & private chef's table.",
                "UtensilsCrossed",
            ),
            (
                "Emerald Sunset Lawn",
                Facility.CategoryTag.EVENT_SPACE,
                "Open-air manicured lawn for sunset cocktails and intimate ceremonies.",
                "Trees",
            ),
            (
                "Wellness Spa & Kayaking",
                Facility.CategoryTag.ACTIVITY,
                "Guided nature trails, Ayurvedic spa therapies, and lake kayaking.",
                "Sparkles",
            ),
        ]
        for fname, tag, fdesc, icon in resort_facilities:
            Facility.objects.get_or_create(
                property=prop_a,
                business_category=resort,
                name=fname,
                defaults={
                    "category_tag": tag,
                    "description": fdesc,
                    "icon_name": icon,
                },
            )

        villa_cat, _ = RoomCategory.objects.get_or_create(
            property=prop_a,
            business_category=resort,
            slug="private-pool-villa",
            defaults={
                "name": "Private Pool Villa",
                "description": "Secluded resort villa with private plunge pool, garden deck, and butler service.",
                "max_adults": 3,
                "max_children": 2,
                "base_price_per_night": Decimal("16500.00"),
                "total_rooms": 4,
                "bed_type": "King Canopy Bed",
                "room_size_sqft": 950,
                "facilities_summary": "Private Plunge Pool, Breakfast Included, Resort Activities Access, Wi-Fi",
            },
        )

        deluxe_cat, _ = RoomCategory.objects.get_or_create(
            property=prop_a,
            business_category=rooms,
            slug="imperial-deluxe-room",
            defaults={
                "name": "Imperial Deluxe Room",
                "description": "Warm ivory interiors, marble bath, and sweeping estate views.",
                "max_adults": 2,
                "max_children": 1,
                "base_price_per_night": Decimal("6500.00"),
                "total_rooms": 6,
                "bed_type": "King Bed",
                "room_size_sqft": 420,
                "facilities_summary": "King Bed, Smart TV, High-Speed Wi-Fi, Rain Shower, Tea/Coffee Bar",
            },
        )
        exec_cat, _ = RoomCategory.objects.get_or_create(
            property=prop_b,
            business_category=rooms,
            slug="executive-city-suite",
            defaults={
                "name": "Executive City Suite",
                "description": "Spacious city suite with dedicated work lounge and skyline views.",
                "max_adults": 2,
                "max_children": 2,
                "base_price_per_night": Decimal("5200.00"),
                "total_rooms": 5,
                "bed_type": "Queen / Twin",
                "room_size_sqft": 520,
                "facilities_summary": "Work Desk, Espresso Machine, Complimentary Breakfast, Airport Transfer Ready",
            },
        )

        for idx in range(1, 5):
            Room.objects.get_or_create(
                property=prop_a,
                room_number=f"V-{100 + idx}",
                defaults={"room_category": villa_cat, "floor": "Ground"},
            )
        for idx in range(1, 7):
            Room.objects.get_or_create(
                property=prop_a,
                room_number=f"20{idx}",
                defaults={"room_category": deluxe_cat, "floor": "2nd Floor"},
            )
        for idx in range(1, 6):
            Room.objects.get_or_create(
                property=prop_b,
                room_number=f"C-30{idx}",
                defaults={"room_category": exec_cat, "floor": "3rd Floor"},
            )

        for name, desc, icon in [
            (
                "Complimentary Valet Parking",
                "Dedicated multi-level parking and uniformed valet service.",
                "Car",
            ),
            (
                "24/7 Concierge & Security",
                "Round-the-clock guest assistance and gated property security.",
                "ShieldCheck",
            ),
            (
                "Curated Fine Dining",
                "In-house culinary team for banquets, resort dining, and room service.",
                "UtensilsCrossed",
            ),
            (
                "High-Speed Enterprise Wi-Fi",
                "Seamless connectivity across halls, suites, and lounges.",
                "Wifi",
            ),
        ]:
            Amenity.objects.get_or_create(
                name=name, defaults={"description": desc, "icon_name": icon}
            )

        if not Testimonial.objects.exists():
            Testimonial.objects.create(
                customer_name="Ananya & Vikram Rao",
                designation_or_event="Grand Ballroom Wedding",
                business_category=conv,
                rating=5,
                quote="Every detail of our 600-guest reception was handled with grace and precision. Truly unforgettable.",
            )
            Testimonial.objects.create(
                customer_name="Meera Krishnan",
                designation_or_event="Weekend Resort Retreat",
                business_category=resort,
                rating=5,
                quote="The private pool villa and evening dining by the lawn felt like an oasis away from the city.",
            )
            Testimonial.objects.create(
                customer_name="Arjun Deshmukh",
                designation_or_event="Executive Stay",
                business_category=rooms,
                rating=5,
                quote="Immaculate suites, quiet elegance, and swift check-in at City Center Residences.",
            )

        self.stdout.write(self.style.SUCCESS("Seeded full demo data successfully!"))
