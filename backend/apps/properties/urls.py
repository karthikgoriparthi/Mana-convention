from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.properties.views import (
    AdminFacilityViewSet,
    AdminPropertyBusinessViewSet,
    AdminPropertyViewSet,
    PublicPropertyViewSet,
)

router = DefaultRouter()
router.register("properties", PublicPropertyViewSet, basename="public-properties")
router.register("admin/properties", AdminPropertyViewSet, basename="admin-properties")
router.register(
    "admin/property-businesses",
    AdminPropertyBusinessViewSet,
    basename="admin-property-businesses",
)
router.register("admin/facilities", AdminFacilityViewSet, basename="admin-facilities")

urlpatterns = [
    path("", include(router.urls)),
]
