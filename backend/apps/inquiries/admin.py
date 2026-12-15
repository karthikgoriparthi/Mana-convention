from django.contrib import admin
from apps.inquiries.models import ContactMessage, Inquiry

admin.site.register(Inquiry)
admin.site.register(ContactMessage)
