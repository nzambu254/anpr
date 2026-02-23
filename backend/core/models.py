"""
Core domain models for Riverside Estate ANPR.

User roles
----------
- admin    – full system control
- security – gate operations only
- tenant   – residents of the estate
"""

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user with a role field."""

    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        SECURITY = "security", "Security Guard"
        TENANT = "tenant", "Tenant"

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.TENANT,
    )
    phone = models.CharField(max_length=20, blank=True)
    house_number = models.CharField(max_length=10, blank=True)
    firebase_uid = models.CharField(max_length=128, blank=True, db_index=True)

    class Meta:
        ordering = ["username"]

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    # Convenience role checks
    @property
    def is_admin_user(self):
        return self.role == self.Role.ADMIN

    @property
    def is_security(self):
        return self.role == self.Role.SECURITY

    @property
    def is_tenant(self):
        return self.role == self.Role.TENANT


class Vehicle(models.Model):
    """A vehicle registered to a tenant."""

    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="vehicles",
        limit_choices_to={"role": User.Role.TENANT},
    )
    plate_number = models.CharField(max_length=20, unique=True, db_index=True)
    make = models.CharField(max_length=50, blank=True)
    model = models.CharField(max_length=50, blank=True)
    colour = models.CharField(max_length=30, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.plate_number} – {self.owner.username}"


class GuestPass(models.Model):
    """Temporary access pass for a guest vehicle."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        DENIED = "denied", "Denied"
        EXPIRED = "expired", "Expired"

    tenant = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="guest_passes",
        limit_choices_to={"role": User.Role.TENANT},
    )
    guest_name = models.CharField(max_length=100)
    guest_plate = models.CharField(max_length=20)
    reason = models.TextField(blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
    )
    valid_from = models.DateTimeField()
    valid_until = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Guest {self.guest_name} ({self.guest_plate}) – {self.status}"


class GateEvent(models.Model):
    """Log of every vehicle scanned at the gate."""

    class Action(models.TextChoices):
        ENTRY = "entry", "Entry"
        EXIT = "exit", "Exit"

    class Result(models.TextChoices):
        APPROVED = "approved", "Approved"
        DENIED = "denied", "Denied"
        PENDING = "pending", "Pending"

    plate_number = models.CharField(max_length=20, db_index=True)
    plate_image = models.ImageField(upload_to="plate_images/", blank=True)
    action = models.CharField(max_length=5, choices=Action.choices, default=Action.ENTRY)
    result = models.CharField(max_length=10, choices=Result.choices, default=Result.PENDING)
    matched_vehicle = models.ForeignKey(
        Vehicle, on_delete=models.SET_NULL, null=True, blank=True
    )
    matched_guest_pass = models.ForeignKey(
        GuestPass, on_delete=models.SET_NULL, null=True, blank=True
    )
    guard = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        limit_choices_to={"role": User.Role.SECURITY},
    )
    notes = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]

    def __str__(self):
        return f"{self.plate_number} – {self.action} – {self.result} @ {self.timestamp:%Y-%m-%d %H:%M}"
