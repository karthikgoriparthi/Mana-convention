from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from apps.accounts.permissions import CanManageContent, filter_queryset_by_user_scope
from apps.gallery.models import GalleryImage
from apps.gallery.serializers import GalleryImageSerializer


class PublicGalleryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = GalleryImage.objects.select_related(
        "business_category", "property"
    ).order_by("display_order", "-created_at")
    serializer_class = GalleryImageSerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filterset_fields = ["business_category__slug", "property", "is_featured"]


class AdminGalleryViewSet(viewsets.ModelViewSet):
    serializer_class = GalleryImageSerializer
    permission_classes = [CanManageContent]
    filterset_fields = ["business_category", "business_category__slug", "property", "is_featured"]
    search_fields = ["title", "caption"]

    def get_queryset(self):
        qs = GalleryImage.objects.select_related(
            "business_category", "property"
        ).order_by("display_order", "-created_at")
        return filter_queryset_by_user_scope(qs, self.request.user)
