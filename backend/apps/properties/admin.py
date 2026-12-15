from django.contrib import admin
from apps.properties.models import Facility, Property, PropertyBusiness

admin.site.register(Property)
admin.site.register(PropertyBusiness)
admin.site.register(Facility)
