"""
API URL configuration.
"""

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # Auth
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/login/", views.LoginView.as_view(), name="login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/me/", views.MeView.as_view(), name="me"),

    # Dashboard
    path("dashboard/", views.DashboardView.as_view(), name="dashboard"),

    # ⭐ Plate Scanning (the core feature)
    path("security/scan/", views.PlateScanView.as_view(), name="plate-scan"),

    # Admin
    path("admin/users/", views.AdminUserListView.as_view(), name="admin-users"),
    path("admin/users/<int:pk>/", views.AdminUserDetailView.as_view(), name="admin-user-detail"),
    path("admin/events/", views.AdminGateEventListView.as_view(), name="admin-events"),
    path("admin/vehicles/", views.AdminVehicleListView.as_view(), name="admin-vehicles"),
    path("admin/guests/", views.AdminGuestPassListView.as_view(), name="admin-guests"),

    # Security
    path("security/events/", views.SecurityGateEventListView.as_view(), name="security-events"),

    # Tenant
    path("tenant/vehicles/", views.TenantVehicleListView.as_view(), name="tenant-vehicles"),
    path("tenant/vehicles/<int:pk>/", views.TenantVehicleDetailView.as_view(), name="tenant-vehicle-detail"),
    path("tenant/guests/", views.TenantGuestPassListView.as_view(), name="tenant-guests"),
    path("tenant/guests/<int:pk>/", views.TenantGuestPassDetailView.as_view(), name="tenant-guest-detail"),
]
