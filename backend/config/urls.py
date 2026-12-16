from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve


def health_check(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/health/", health_check, name="health-check"),
    path("django-admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.businesses.urls")),
    path("api/", include("apps.properties.urls")),
    path("api/", include("apps.customers.urls")),
    path("api/", include("apps.inquiries.urls")),
    path("api/", include("apps.bookings.urls")),
    path("api/", include("apps.payments.urls")),
    path("api/", include("apps.gallery.urls")),
    path("api/", include("apps.content.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
