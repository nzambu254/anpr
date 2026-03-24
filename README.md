# Riverside Estate ANPR System

An Automatic Number Plate Recognition (ANPR) access control system for a residential estate, built with **Django REST Framework**, **React**, and **Cloud Firestore**.

## Architecture

```
React Frontend (Port 3000)
        ↕  REST API + JWT
Django Backend (Port 8000)
        ↕  Firebase Admin SDK
Cloud Firestore
        ↕  Real-time listeners
React Frontend (live updates)
```

## User Roles

| Role     | Access                                      |
| -------- | ------------------------------------------- |
| Admin    | Full system control, user management        |
| Security | Gate operations, plate scanning             |
| Tenant   | Vehicle registration, guest pass management |

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy your Firebase service account JSON as firebase_config.json
cp .env.example .env            # then edit with your values

python manage.py makemigrations core
python manage.py migrate
python manage.py seed_users     # creates admin / security1 / tenant1
python manage.py runserver
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env            # then edit with your Firebase config
npm start
```

### 3. Test Credentials

| User      | Password    | Role     |
| --------- | ----------- | -------- |
| admin     | admin123    | Admin    |
| security1 | security123 | Security |
| tenant1   | tenant123   | Tenant   |

in flutter app
cd anpr_app
flutter pub get
flutter devices

Open a new terminal (keep this one open the whole time you use the app):

adb reverse tcp:8000 tcp:8000
flutter run

python manage.py runserver 0.0.0.0:8000
