from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import (
    IsAdminOrSuperAdmin,
    IsStaffMember,
    filter_queryset_by_user_scope,
)
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory
from apps.businesses.serializers import (
    BusinessCategorySerializer,
    HallSerializer,
    RoomCategorySerializer,
    RoomSerializer,
)
from apps.businesses.utils import ensure_core_businesses
from apps.properties.models import Facility, PropertyBusiness
from apps.properties.serializers import FacilitySerializer, PropertyBusinessSerializer


class PublicBusinessViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = BusinessCategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        ensure_core_businesses()
        return BusinessCategory.objects.filter(is_active=True).order_by("display_order")


class PublicHallViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Hall.objects.filter(is_active=True).select_related(
        "property", "business_category"
    )
    serializer_class = HallSerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["property"]


class PublicRoomCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = RoomCategory.objects.filter(is_active=True).select_related(
        "property", "business_category"
    )
    serializer_class = RoomCategorySerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["property", "business_category__slug"]


class PublicRoomViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        Room.objects.filter(status=Room.Status.AVAILABLE, room_category__is_active=True)
        .select_related("property", "room_category", "room_category__business_category")
        .order_by("room_number")
    )
    serializer_class = RoomSerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["property", "room_category", "room_category__business_category__slug"]


class PublicResortOverviewView(APIView):
    """Returns Resort business overview, property links, facilities, and resort accommodations."""

    permission_classes = [AllowAny]

    def get(self, request):
        ensure_core_businesses()
        resort_biz = BusinessCategory.objects.filter(
            slug=BusinessCategory.SlugChoices.RESORT, is_active=True
        ).first()
        if not resort_biz:
            return Response({"business": None, "properties": [], "facilities": [], "accommodations": []})

        prop_links = PropertyBusiness.objects.filter(
            business_category=resort_biz, is_active=True, property__is_active=True
        ).select_related("property", "business_category")

        facilities = Facility.objects.filter(
            business_category=resort_biz, is_active=True
        ).select_related("property", "business_category")

        accommodations = RoomCategory.objects.filter(
            business_category=resort_biz, is_active=True
        ).select_related("property", "business_category")

        return Response(
            {
                "business": BusinessCategorySerializer(resort_biz).data,
                "properties": PropertyBusinessSerializer(prop_links, many=True).data,
                "facilities": FacilitySerializer(facilities, many=True).data,
                "accommodations": RoomCategorySerializer(accommodations, many=True).data,
            }
        )


class AdminBusinessViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessCategorySerializer

    def get_queryset(self):
        ensure_core_businesses()
        return BusinessCategory.objects.all().order_by("display_order")

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsStaffMember()]
        return [IsAdminOrSuperAdmin()]


class AdminHallViewSet(viewsets.ModelViewSet):
    serializer_class = HallSerializer
    filterset_fields = ["property", "is_active"]
    search_fields = ["name", "description"]

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsStaffMember()]
        return [IsAdminOrSuperAdmin()]

    def get_queryset(self):
        qs = Hall.objects.select_related("property", "business_category").all()
        return filter_queryset_by_user_scope(qs, self.request.user)


class AdminRoomCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = RoomCategorySerializer
    filterset_fields = ["property", "business_category", "business_category__slug", "is_active"]
    search_fields = ["name", "description"]

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsStaffMember()]
        return [IsAdminOrSuperAdmin()]

    def get_queryset(self):
        qs = RoomCategory.objects.select_related("property", "business_category").all()
        return filter_queryset_by_user_scope(qs, self.request.user)


class AdminRoomViewSet(viewsets.ModelViewSet):
    serializer_class = RoomSerializer
    filterset_fields = [
        "property",
        "room_category",
        "room_category__business_category__slug",
        "status",
    ]
    search_fields = ["room_number", "floor", "notes"]

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsStaffMember()]
        return [IsAdminOrSuperAdmin()]

    def get_queryset(self):
        qs = Room.objects.select_related(
            "property", "room_category", "room_category__business_category"
        ).all()
        return filter_queryset_by_user_scope(
            qs,
            self.request.user,
            business_field="room_category__business_category_id",
            property_field="property_id",
        )
