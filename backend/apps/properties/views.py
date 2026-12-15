from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrSuperAdmin, IsStaffMember, IsSuperAdmin
from apps.businesses.models import Hall, RoomCategory
from apps.businesses.serializers import HallSerializer, RoomCategorySerializer
from apps.gallery.models import GalleryImage
from apps.gallery.serializers import GalleryImageSerializer
from apps.properties.models import Facility, Property, PropertyBusiness
from apps.properties.serializers import (
    FacilitySerializer,
    PropertyBusinessSerializer,
    PropertySerializer,
)


class PublicPropertyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        Property.objects.filter(is_active=True)
        .prefetch_related("property_businesses__business_category", "facilities")
        .order_by("name")
    )
    serializer_class = PropertySerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["city", "property_businesses__business_category__slug"]

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_url_kwarg or self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if str(lookup).isdigit():
            return get_object_or_404(qs, pk=lookup)
        return get_object_or_404(qs, slug=lookup)

    @action(detail=True, methods=["get"])
    def details(self, request, pk=None):
        prop = self.get_object()
        halls = Hall.objects.filter(property=prop, is_active=True).select_related(
            "property", "business_category"
        )
        room_categories = RoomCategory.objects.filter(
            property=prop, is_active=True
        ).select_related("property", "business_category")
        gallery = GalleryImage.objects.filter(property=prop).select_related(
            "business_category", "property"
        )
        return Response(
            {
                "property": PropertySerializer(prop, context={"request": request}).data,
                "halls": HallSerializer(halls, many=True, context={"request": request}).data,
                "room_categories": RoomCategorySerializer(
                    room_categories, many=True, context={"request": request}
                ).data,
                "gallery": GalleryImageSerializer(
                    gallery, many=True, context={"request": request}
                ).data,
            }
        )


class AdminPropertyViewSet(viewsets.ModelViewSet):
    serializer_class = PropertySerializer
    search_fields = ["name", "city", "address", "email", "phone"]
    filterset_fields = ["is_active", "city"]

    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [IsStaffMember()]
        return [IsSuperAdmin()]

    def get_queryset(self):
        qs = Property.objects.prefetch_related(
            "property_businesses__business_category", "facilities"
        ).order_by("name")
        user = self.request.user
        if user.is_super_admin:
            return qs
        assigned_prop_ids = list(user.assigned_properties.values_list("id", flat=True))
        if assigned_prop_ids:
            return qs.filter(id__in=assigned_prop_ids)
        assigned_biz_ids = list(user.assigned_businesses.values_list("id", flat=True))
        return qs.filter(property_businesses__business_category_id__in=assigned_biz_ids).distinct()


class AdminPropertyBusinessViewSet(viewsets.ModelViewSet):
    queryset = PropertyBusiness.objects.select_related(
        "property", "business_category"
    ).all()
    serializer_class = PropertyBusinessSerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["property", "business_category", "is_active"]


class AdminFacilityViewSet(viewsets.ModelViewSet):
    queryset = Facility.objects.select_related("property", "business_category").all()
    serializer_class = FacilitySerializer
    permission_classes = [IsAdminOrSuperAdmin]
    filterset_fields = ["property", "business_category", "category_tag", "is_active"]
    search_fields = ["name", "description"]
