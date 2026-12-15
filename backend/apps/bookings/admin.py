from django.contrib import admin
from apps.bookings.models import AvailabilityBlock, Booking, BookingResource

admin.site.register(Booking)
admin.site.register(BookingResource)
admin.site.register(AvailabilityBlock)
