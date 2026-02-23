"""
Custom DRF permission classes for role-based access control.
"""

from rest_framework.permissions import BasePermission


class IsAdminUser(BasePermission):
    """Allow access only to users with the *admin* role."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "admin"
        )


class IsSecurityGuard(BasePermission):
    """Allow access only to users with the *security* role."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "security"
        )


class IsTenant(BasePermission):
    """Allow access only to users with the *tenant* role."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "tenant"
        )


class IsAdminOrSecurity(BasePermission):
    """Allow access to admins and security guards."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ("admin", "security")
        )


class IsOwnerOrAdmin(BasePermission):
    """Object-level: allow the owning tenant or any admin."""

    def has_object_permission(self, request, view, obj):
        if request.user.role == "admin":
            return True
        # Works for objects with an `owner` or `tenant` FK
        owner = getattr(obj, "owner", None) or getattr(obj, "tenant", None)
        return owner == request.user
