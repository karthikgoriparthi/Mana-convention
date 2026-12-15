from django.contrib import admin
from apps.content.models import Amenity, Testimonial, WebsiteContent

admin.site.register(Amenity)
admin.site.register(Testimonial)
admin.site.register(WebsiteContent)
