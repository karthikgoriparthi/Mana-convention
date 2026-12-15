from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.bookings.views import (
    AdminAvailabilityBlockViewSet,
    AdminBookingViewSet,
    AdminCalendarView,
    AvailabilityCheckView,
)

router = DefaultRouter()
router.register("admin/bookings", AdminBookingViewSet, basename="admin-bookings")
router.register(
    "admin/availability-blocks",
    AdminAvailabilityBlockViewSet,
    basename="admin-availability-blocks",
)

urlpatterns = [
    path("availability/", AvailabilityCheckView.as_view(), name="public-availability"),
    path("admin/availability/", AvailabilityCheckView.as_view(), name="admin-availability"),
    path("admin/calendar/", AdminCalendarView.as_view(), name="admin-calendar"),
    path("", include(router.urls)),
]
