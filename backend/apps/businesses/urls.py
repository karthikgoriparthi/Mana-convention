from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.businesses.views import (
    AdminBusinessViewSet,
    AdminHallViewSet,
    AdminRoomCategoryViewSet,
    AdminRoomViewSet,
    PublicBusinessViewSet,
    PublicHallViewSet,
    PublicResortOverviewView,
    PublicRoomCategoryViewSet,
    PublicRoomViewSet,
)

router = DefaultRouter()
router.register("businesses", PublicBusinessViewSet, basename="public-businesses")
router.register("halls", PublicHallViewSet, basename="public-halls")
router.register(
    "room-categories", PublicRoomCategoryViewSet, basename="public-room-categories"
)
router.register("rooms", PublicRoomViewSet, basename="public-rooms")
router.register("admin/businesses", AdminBusinessViewSet, basename="admin-businesses")
router.register("admin/halls", AdminHallViewSet, basename="admin-halls")
router.register(
    "admin/room-categories",
    AdminRoomCategoryViewSet,
    basename="admin-room-categories",
)
router.register("admin/rooms", AdminRoomViewSet, basename="admin-rooms")

urlpatterns = [
    path("resorts/", PublicResortOverviewView.as_view(), name="public-resorts"),
    path("", include(router.urls)),
]
