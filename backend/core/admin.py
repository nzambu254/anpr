from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Vehicle, GuestPass, GateEvent


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("username", "email", "role", "house_number", "is_active")
    list_filter = ("role", "is_active")
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Estate Info", {"fields": ("role", "phone", "house_number", "firebase_uid")}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("Estate Info", {"fields": ("role", "phone", "house_number")}),
    )


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("plate_number", "owner", "make", "model", "is_active")
    list_filter = ("is_active",)
    search_fields = ("plate_number", "owner__username")


@admin.register(GuestPass)
class GuestPassAdmin(admin.ModelAdmin):
    list_display = ("guest_name", "guest_plate", "tenant", "status", "valid_from", "valid_until")
    list_filter = ("status",)
    search_fields = ("guest_name", "guest_plate", "tenant__username")


@admin.register(GateEvent)
class GateEventAdmin(admin.ModelAdmin):
    list_display = ("plate_number", "action", "result", "guard", "timestamp")
    list_filter = ("action", "result")
    search_fields = ("plate_number",)
