from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import CanManageContent
from apps.content.models import Amenity, Testimonial, WebsiteContent
from apps.content.serializers import (
    AmenitySerializer,
    TestimonialSerializer,
    WebsiteContentSerializer,
)


def get_or_create_website_content():
    obj = WebsiteContent.objects.first()
    if not obj:
        obj = WebsiteContent.objects.create(
            why_choose_us=[
                "Independent & dedicated hospitality management across three signature experiences",
                "Transparent pricing, attentive event coordination, and bespoke guest care",
                "Strategically situated properties with modern architecture and timeless comfort",
            ]
        )
    return obj


class PublicWebsiteContentView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        content = get_or_create_website_content()
        return Response(WebsiteContentSerializer(content, context={"request": request}).data)


class AdminWebsiteContentView(APIView):
    permission_classes = [CanManageContent]

    def get(self, request):
        content = get_or_create_website_content()
        return Response(WebsiteContentSerializer(content, context={"request": request}).data)

    def patch(self, request):
        content = get_or_create_website_content()
        serializer = WebsiteContentSerializer(
            content, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def put(self, request):
        return self.patch(request)


class PublicAmenityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Amenity.objects.filter(is_active=True).select_related(
        "business_category", "property"
    )
    serializer_class = AmenitySerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["business_category__slug", "property"]


class AdminAmenityViewSet(viewsets.ModelViewSet):
    queryset = Amenity.objects.select_related("business_category", "property").all()
    serializer_class = AmenitySerializer
    permission_classes = [CanManageContent]
    filterset_fields = ["business_category", "property", "is_active"]
    search_fields = ["name", "description"]


class PublicTestimonialViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Testimonial.objects.filter(is_published=True).select_related(
        "business_category"
    )
    serializer_class = TestimonialSerializer
    permission_classes = [AllowAny]
    pagination_class = None


class AdminTestimonialViewSet(viewsets.ModelViewSet):
    queryset = Testimonial.objects.select_related("business_category").all()
    serializer_class = TestimonialSerializer
    permission_classes = [CanManageContent]
    filterset_fields = ["business_category", "is_published"]
    search_fields = ["customer_name", "quote"]
