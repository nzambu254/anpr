"""
DRF serializers for the ANPR API.
"""

from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from core.models import User, Vehicle, GuestPass, GateEvent


# ---------------------------------------------------------------------------
# Auth / User
# ---------------------------------------------------------------------------

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "phone", "house_number")

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
            phone=validated_data.get("phone", ""),
            house_number=validated_data.get("house_number", ""),
            role=User.Role.TENANT,
        )


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "role", "phone", "house_number", "is_active")
        read_only_fields = ("id", "username", "role")


class UserAdminSerializer(serializers.ModelSerializer):
    """Admin can create/edit users of any role."""
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = (
            "id", "username", "email", "password", "role", "phone",
            "house_number", "is_active", "date_joined",
        )
        read_only_fields = ("id", "date_joined")

    def create(self, validated_data):
        password = validated_data.pop("password", "changeme123")
        user = User(**validated_data)
        user.set_password(password)
        if user.role == User.Role.ADMIN:
            user.is_staff = True
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


# ---------------------------------------------------------------------------
# Vehicles
# ---------------------------------------------------------------------------

class VehicleSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    owner_house = serializers.CharField(source="owner.house_number", read_only=True)

    class Meta:
        model = Vehicle
        fields = (
            "id", "owner", "owner_username", "owner_house", "plate_number",
            "make", "model", "colour", "is_active", "created_at",
        )
        read_only_fields = ("id", "created_at", "owner")


# ---------------------------------------------------------------------------
# Guest Passes
# ---------------------------------------------------------------------------

class GuestPassSerializer(serializers.ModelSerializer):
    tenant_username = serializers.CharField(source="tenant.username", read_only=True)
    tenant_house = serializers.CharField(source="tenant.house_number", read_only=True)

    class Meta:
        model = GuestPass
        fields = (
            "id", "tenant", "tenant_username", "tenant_house", "guest_name",
            "guest_plate", "reason", "status",
            "valid_from", "valid_until", "created_at",
        )
        read_only_fields = ("id", "created_at", "tenant")


# ---------------------------------------------------------------------------
# Gate Events
# ---------------------------------------------------------------------------

class GateEventSerializer(serializers.ModelSerializer):
    guard_username = serializers.CharField(source="guard.username", read_only=True, default=None)

    class Meta:
        model = GateEvent
        fields = (
            "id", "plate_number", "plate_image", "action", "result",
            "matched_vehicle", "matched_guest_pass",
            "guard", "guard_username", "notes", "timestamp",
        )
        read_only_fields = ("id", "timestamp")


# ---------------------------------------------------------------------------
# Plate Scan (input)
# ---------------------------------------------------------------------------

class PlateScanSerializer(serializers.Serializer):
    """Accepts an image upload OR a manual plate number."""
    image = serializers.ImageField(required=False)
    plate_number = serializers.CharField(required=False, max_length=20)

    def validate(self, data):
        if not data.get("image") and not data.get("plate_number"):
            raise serializers.ValidationError(
                "Provide either an image or a plate_number."
            )
        return data
