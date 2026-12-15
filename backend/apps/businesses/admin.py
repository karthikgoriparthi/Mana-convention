from django.contrib import admin
from apps.businesses.models import BusinessCategory, Hall, Room, RoomCategory

admin.site.register(BusinessCategory)
admin.site.register(Hall)
admin.site.register(RoomCategory)
admin.site.register(Room)
