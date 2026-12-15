from rest_framework import viewsets

from apps.accounts.permissions import IsStaffMember
from apps.customers.models import Customer
from apps.customers.serializers import CustomerDetailSerializer, CustomerSerializer


class AdminCustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by("-created_at")
    permission_classes = [IsStaffMember]
    search_fields = ["full_name", "phone", "normalized_phone", "email", "address"]
    filterset_fields = ["needs_merge_review"]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return CustomerDetailSerializer
        return CustomerSerializer
