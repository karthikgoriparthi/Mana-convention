from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.inquiries.views import (
    AdminContactMessageViewSet,
    AdminInquiryViewSet,
    PublicContactCreateView,
    PublicInquiryCreateView,
)

router = DefaultRouter()
router.register("admin/inquiries", AdminInquiryViewSet, basename="admin-inquiries")
router.register(
    "admin/contact-messages",
    AdminContactMessageViewSet,
    basename="admin-contact-messages",
)

urlpatterns = [
    path("inquiries/", PublicInquiryCreateView.as_view(), name="public-inquiries"),
    path("contact/", PublicContactCreateView.as_view(), name="public-contact"),
    path("", include(router.urls)),
]
