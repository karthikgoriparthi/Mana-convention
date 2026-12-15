from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.gallery.views import AdminGalleryViewSet, PublicGalleryViewSet

router = DefaultRouter()
router.register("gallery", PublicGalleryViewSet, basename="public-gallery")
router.register("admin/gallery", AdminGalleryViewSet, basename="admin-gallery")

urlpatterns = [
    path("", include(router.urls)),
]
