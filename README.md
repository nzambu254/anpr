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
verify the turnnel
adb reverse --list

if it does not show

# Kill the ADB server

adb kill-server

# Start ADB server

adb start-server

# Verify your device is connected

adb devices

# Should show your device as "device" (not "unauthorized")

# Now set up the reverse tunnel

adb reverse tcp:8000 tcp:8000

# Verify it worked

adb reverse --list

# Should now show: tcp:8000 tcp:8000

if you have an emulator which i think you dont use this

# Set up reverse tunnel on your physical device

adb -s R92Y70NKPQT reverse tcp:8000 tcp:8000

# Verify it worked

adb -s R92Y70NKPQT reverse --list

# Should now show: tcp:8000 tcp:8000

# Check that your device is still there

adb -s R92Y70NKPQT devices

flutter run

python manage.py runserver 0.0.0.0:8000
