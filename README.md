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

| Role     | Access                                    |
|----------|-------------------------------------------|
| Admin    | Full system control, user management      |
| Security | Gate operations, plate scanning            |
| Tenant   | Vehicle registration, guest pass management|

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

| User       | Password      | Role     |
|------------|---------------|----------|
| admin      | admin123      | Admin    |
| security1  | security123   | Security |
| tenant1    | tenant123     | Tenant   |

## Project Structure

```
riverside-estate-anpr/
├── backend/
│   ├── anpr_project/          # Django project settings & config
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── firebase_service.py
│   │   └── wsgi.py
│   ├── core/                  # Models, permissions, admin, commands
│   │   ├── models.py          # User, Vehicle, GuestPass, GateEvent
│   │   ├── permissions.py     # IsAdminUser, IsSecurityGuard, IsTenant, etc.
│   │   ├── admin.py
│   │   └── management/commands/seed_users.py
│   ├── api/                   # DRF serializers, views, URL routing
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── contexts/AuthContext.js
│   │   ├── services/
│   │   │   ├── api.js         # Axios instance with JWT interceptor
│   │   │   └── firebase.js    # Firebase client SDK init
│   │   ├── components/common/
│   │   │   ├── Navbar.js
│   │   │   └── ProtectedRoute.js
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   ├── AdminDashboard.js
│   │   │   ├── SecurityDashboard.js
│   │   │   └── TenantDashboard.js
│   │   ├── App.js             # Router with role-based guards
│   │   └── index.js
│   ├── package.json
│   └── .env.example
└── README.md
```

## API Endpoints

| Method | Path                       | Access          |
|--------|----------------------------|-----------------|
| POST   | /api/auth/register/        | Public          |
| POST   | /api/auth/login/           | Public          |
| POST   | /api/auth/refresh/         | Authenticated   |
| GET    | /api/auth/me/              | Authenticated   |
| GET    | /api/dashboard/            | Authenticated   |
| GET    | /api/admin/users/          | Admin           |
| GET    | /api/admin/events/         | Admin           |
| GET    | /api/security/events/      | Admin, Security |
| POST   | /api/security/events/create/ | Admin, Security |
| GET    | /api/tenant/vehicles/      | Admin, Tenant   |
| POST   | /api/tenant/vehicles/      | Tenant          |
| GET    | /api/tenant/guests/        | Admin, Tenant   |
| POST   | /api/tenant/guests/        | Tenant          |

## Next Steps

After getting the boilerplate running, build out these features:

- [ ] **ANPR Engine** – Webcam capture → OpenCV pre-processing → Tesseract OCR
- [ ] **Gate Control Logic** – Match plate against registered vehicles & guest passes
- [ ] **Firebase Real-time Notifications** – Push alerts to tenants on guest arrival
- [ ] **Admin User Management** – CRUD table for all users
- [ ] **Reporting & Charts** – Gate event analytics with Recharts
- [ ] **Production Deployment** – Docker, PostgreSQL, Nginx, SSL
