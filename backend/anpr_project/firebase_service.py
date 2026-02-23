"""
Firebase integration service – Firestore.

Initialises the Firebase Admin SDK once and provides helper functions
for reading/writing to Cloud Firestore.
"""

import firebase_admin
from firebase_admin import credentials, firestore
from django.conf import settings

_firebase_app = None
_firestore_client = None


def get_firebase_app():
    """Return the initialised Firebase app (singleton)."""
    global _firebase_app
    if _firebase_app is None:
        cred = credentials.Certificate(str(settings.FIREBASE_CONFIG_PATH))
        _firebase_app = firebase_admin.initialize_app(cred)
    return _firebase_app


def get_db():
    """Return the Firestore client (singleton)."""
    global _firestore_client
    if _firestore_client is None:
        get_firebase_app()
        _firestore_client = firestore.client()
    return _firestore_client


# ---------------------------------------------------------------------------
# Convenience helpers – extend as the project grows
# ---------------------------------------------------------------------------

def push_notification(user_id: str, payload: dict):
    """Add a notification document for *user_id*."""
    db = get_db()
    db.collection("notifications").document(user_id).collection("items").add(payload)


def add_gate_event(event_data: dict):
    """Log a gate access event to the gate_events collection."""
    db = get_db()
    db.collection("gate_events").add(event_data)


def get_registered_plates():
    """Return all registered vehicle plates from Firestore."""
    db = get_db()
    docs = db.collection("vehicles").stream()
    plates = []
    for doc in docs:
        data = doc.to_dict()
        if "plate_number" in data:
            plates.append(data["plate_number"].upper())
    return plates


def sync_vehicle_to_firestore(vehicle):
    """Sync a Django Vehicle instance to Firestore for real-time access."""
    db = get_db()
    db.collection("vehicles").document(str(vehicle.id)).set({
        "plate_number": vehicle.plate_number.upper(),
        "owner_id": vehicle.owner_id,
        "owner_username": vehicle.owner.username,
        "make": vehicle.make,
        "model": vehicle.model,
        "colour": vehicle.colour,
        "is_active": vehicle.is_active,
    })


def sync_guest_pass_to_firestore(guest_pass):
    """Sync a Django GuestPass instance to Firestore for real-time access."""
    db = get_db()
    db.collection("guest_passes").document(str(guest_pass.id)).set({
        "guest_name": guest_pass.guest_name,
        "guest_plate": guest_pass.guest_plate.upper(),
        "tenant_id": guest_pass.tenant_id,
        "status": guest_pass.status,
        "valid_from": guest_pass.valid_from.isoformat(),
        "valid_until": guest_pass.valid_until.isoformat(),
    })
