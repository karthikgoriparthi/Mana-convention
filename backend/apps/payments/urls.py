from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.payments.views import (
    AdminDashboardView,
    AdminPaymentViewSet,
    AdminReportsView,
)

router = DefaultRouter()
router.register("admin/payments", AdminPaymentViewSet, basename="admin-payments")

urlpatterns = [
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("admin/reports/", AdminReportsView.as_view(), name="admin-reports"),
    path("", include(router.urls)),
]
