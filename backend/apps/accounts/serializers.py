from django.contrib.auth import authenticate
from rest_framework import serializers

from apps.accounts.models import User


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    assigned_business_slugs = serializers.SerializerMethodField()
    is_super_admin = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "phone",
            "role",
            "is_super_admin",
            "assigned_businesses",
            "assigned_business_slugs",
            "assigned_properties",
            "can_record_payments",
            "can_manage_inquiries",
            "can_manage_content",
            "is_active",
            "date_joined",
        ]
        read_only_fields = ["id", "date_joined"]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_assigned_business_slugs(self, obj):
        if obj.is_super_admin:
            return ["convention-hall", "resort", "rooms"]
        return list(obj.assigned_businesses.values_list("slug", flat=True))


class StaffManageSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "phone",
            "role",
            "assigned_businesses",
            "assigned_properties",
            "can_record_payments",
            "can_manage_inquiries",
            "can_manage_content",
            "is_active",
            "password",
        ]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        businesses = validated_data.pop("assigned_businesses", [])
        properties = validated_data.pop("assigned_properties", [])
        if not password:
            raise serializers.ValidationError({"password": "Password is required for new users."})
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        if businesses:
            user.assigned_businesses.set(businesses)
        if properties:
            user.assigned_properties.set(properties)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        businesses = validated_data.pop("assigned_businesses", None)
        properties = validated_data.pop("assigned_properties", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        if password:
            instance.set_password(password)
        instance.save()
        if businesses is not None:
            instance.assigned_businesses.set(businesses)
        if properties is not None:
            instance.assigned_properties.set(properties)
        return instance


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            username=attrs.get("username"),
            password=attrs.get("password"),
        )
        if not user:
            raise serializers.ValidationError("Invalid username or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account has been deactivated.")
        attrs["user"] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
