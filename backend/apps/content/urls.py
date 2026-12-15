from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.content.views import (
    AdminAmenityViewSet,
    AdminTestimonialViewSet,
    AdminWebsiteContentView,
    PublicAmenityViewSet,
    PublicTestimonialViewSet,
    PublicWebsiteContentView,
)

router = DefaultRouter()
router.register("amenities", PublicAmenityViewSet, basename="public-amenities")
router.register("testimonials", PublicTestimonialViewSet, basename="public-testimonials")
router.register("admin/amenities", AdminAmenityViewSet, basename="admin-amenities")
router.register(
    "admin/testimonials", AdminTestimonialViewSet, basename="admin-testimonials"
)

urlpatterns = [
    path("website-content/", PublicWebsiteContentView.as_view(), name="public-website-content"),
    path("admin/website-content/", AdminWebsiteContentView.as_view(), name="admin-website-content"),
    path("", include(router.urls)),
]
