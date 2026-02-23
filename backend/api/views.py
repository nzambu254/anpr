"""
API views for the ANPR system.

Key endpoint: POST /api/security/scan/
  - Accepts image upload or manual plate number
  - Runs OCR → plate matching → logs gate event → returns result
"""

from rest_framework import generics, status, views, parsers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.utils import timezone

from core.models import User, Vehicle, GuestPass, GateEvent
from core.permissions import (
    IsAdminUser, IsSecurityGuard, IsTenant, IsAdminOrSecurity, IsOwnerOrAdmin,
)
from core.plate_recognition import extract_plate_text, match_plate
from .serializers import (
    RegisterSerializer, UserSerializer, UserAdminSerializer,
    VehicleSerializer, GuestPassSerializer, GateEventSerializer,
    PlateScanSerializer,
)


# ===================================================================
# Custom JWT – include role in token response
# ===================================================================

class CustomTokenSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data["role"] = self.user.role
        data["username"] = self.user.username
        return data


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer


# ===================================================================
# Auth
# ===================================================================

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


# ===================================================================
# Dashboard (role-aware)
# ===================================================================

class DashboardView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        today_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)

        if user.role == User.Role.ADMIN:
            return Response({
                "role": "admin",
                "total_users": User.objects.count(),
                "total_tenants": User.objects.filter(role=User.Role.TENANT).count(),
                "total_guards": User.objects.filter(role=User.Role.SECURITY).count(),
                "total_vehicles": Vehicle.objects.filter(is_active=True).count(),
                "total_events_today": GateEvent.objects.filter(timestamp__gte=today_start).count(),
                "pending_guests": GuestPass.objects.filter(status="pending").count(),
                "recent_events": GateEventSerializer(
                    GateEvent.objects.all()[:10], many=True
                ).data,
            })

        if user.role == User.Role.SECURITY:
            return Response({
                "role": "security",
                "events_today": GateEvent.objects.filter(timestamp__gte=today_start).count(),
                "approved_today": GateEvent.objects.filter(
                    timestamp__gte=today_start, result="approved"
                ).count(),
                "denied_today": GateEvent.objects.filter(
                    timestamp__gte=today_start, result="denied"
                ).count(),
                "recent_events": GateEventSerializer(
                    GateEvent.objects.all()[:20], many=True
                ).data,
                "pending_guests": GuestPassSerializer(
                    GuestPass.objects.filter(status="approved", valid_until__gte=timezone.now())[:10],
                    many=True
                ).data,
            })

        if user.role == User.Role.TENANT:
            return Response({
                "role": "tenant",
                "my_vehicles": VehicleSerializer(
                    Vehicle.objects.filter(owner=user), many=True
                ).data,
                "my_guests": GuestPassSerializer(
                    GuestPass.objects.filter(tenant=user).order_by("-created_at")[:10],
                    many=True
                ).data,
                "my_events": GateEventSerializer(
                    GateEvent.objects.filter(
                        plate_number__in=Vehicle.objects.filter(owner=user).values_list("plate_number", flat=True)
                    )[:10],
                    many=True
                ).data,
            })

        return Response({"detail": "Unknown role."}, status=400)


# ===================================================================
# 🔑 PLATE SCANNING – the core feature
# ===================================================================

class PlateScanView(views.APIView):
    """
    POST /api/security/scan/

    Accepts either:
      - image: a photo of a number plate (multipart upload)
      - plate_number: manual text entry

    Returns OCR result + plate match + gate event log.
    """
    permission_classes = [IsAdminOrSecurity]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser, parsers.JSONParser]

    def post(self, request):
        serializer = PlateScanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        image = serializer.validated_data.get("image")
        manual_plate = serializer.validated_data.get("plate_number")

        ocr_result = None
        plate_number = None

        # If image provided, run OCR
        if image:
            image_bytes = image.read()
            ocr_result = extract_plate_text(image_bytes)

            if ocr_result["success"]:
                plate_number = ocr_result["plate_number"]
            else:
                # OCR failed – return error but don't create gate event
                return Response({
                    "ocr": ocr_result,
                    "match": None,
                    "gate_event": None,
                    "message": ocr_result["error"] or "Could not read plate from image.",
                }, status=200)

        # If manual plate provided (or override OCR)
        if manual_plate:
            plate_number = manual_plate.upper().strip()

        if not plate_number:
            return Response({"error": "No plate number detected."}, status=400)

        # Match plate against database
        match_result = match_plate(plate_number)

        # Determine gate event result
        if match_result["status"] == "approved":
            event_result = "approved"
        elif match_result["status"] == "guest":
            event_result = "approved"
        else:
            event_result = "denied"

        # Log the gate event
        gate_event = GateEvent.objects.create(
            plate_number=plate_number,
            plate_image=image if image else None,
            action="entry",
            result=event_result,
            matched_vehicle_id=match_result["vehicle"]["id"] if match_result["vehicle"] else None,
            matched_guest_pass_id=match_result["guest_pass"]["id"] if match_result["guest_pass"] else None,
            guard=request.user,
            notes=match_result["message"],
        )

        return Response({
            "ocr": ocr_result,
            "match": match_result,
            "gate_event": GateEventSerializer(gate_event).data,
            "message": match_result["message"],
        }, status=200)


# ===================================================================
# Admin endpoints
# ===================================================================

class AdminUserListView(generics.ListCreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserAdminSerializer
    permission_classes = [IsAdminUser]


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = User.objects.all()
    serializer_class = UserAdminSerializer
    permission_classes = [IsAdminUser]


class AdminGateEventListView(generics.ListAPIView):
    queryset = GateEvent.objects.all()
    serializer_class = GateEventSerializer
    permission_classes = [IsAdminUser]


class AdminVehicleListView(generics.ListAPIView):
    queryset = Vehicle.objects.select_related("owner").all()
    serializer_class = VehicleSerializer
    permission_classes = [IsAdminUser]


class AdminGuestPassListView(generics.ListAPIView):
    queryset = GuestPass.objects.select_related("tenant").all()
    serializer_class = GuestPassSerializer
    permission_classes = [IsAdminUser]


# ===================================================================
# Security endpoints
# ===================================================================

class SecurityGateEventListView(generics.ListAPIView):
    serializer_class = GateEventSerializer
    permission_classes = [IsAdminOrSecurity]

    def get_queryset(self):
        return GateEvent.objects.all()[:50]


# ===================================================================
# Tenant endpoints
# ===================================================================

class TenantVehicleListView(generics.ListCreateAPIView):
    serializer_class = VehicleSerializer
    permission_classes = [IsTenant | IsAdminUser]

    def get_queryset(self):
        if self.request.user.role == User.Role.ADMIN:
            return Vehicle.objects.all()
        return Vehicle.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class TenantVehicleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = VehicleSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        if self.request.user.role == User.Role.ADMIN:
            return Vehicle.objects.all()
        return Vehicle.objects.filter(owner=self.request.user)


class TenantGuestPassListView(generics.ListCreateAPIView):
    serializer_class = GuestPassSerializer
    permission_classes = [IsTenant | IsAdminUser]

    def get_queryset(self):
        if self.request.user.role == User.Role.ADMIN:
            return GuestPass.objects.all()
        return GuestPass.objects.filter(tenant=self.request.user)

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.user, status="approved")


class TenantGuestPassDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = GuestPassSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        if self.request.user.role == User.Role.ADMIN:
            return GuestPass.objects.all()
        return GuestPass.objects.filter(tenant=self.request.user)
