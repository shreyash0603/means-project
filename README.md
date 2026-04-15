# 🚨 MEANS — Medical Emergency Alert and Notification System

**TCET | Department of Computer Engineering | University of Mumbai**
**Subject:** Software Engineering Mini Project
**Stack:** MEAN (MongoDB, Express.js, Angular 16, Node.js)

---

## 📐 Architecture Overview

This project is a full implementation of all UML diagrams submitted:
- **SRS** → Functional requirements implemented as API endpoints and UI features
- **DFD (L0, L1, L2)** → Data flows implemented across services, controllers, MongoDB
- **Use-Case Diagram** → Role-based access control (User / Admin / Responder)
- **Class Diagram** → MongoDB models + Angular interfaces (exact attribute/method names preserved)
- **State Diagram** → `EmergencyAlert.status` field with enforced valid transitions
- **Activity Diagram** → `TriggerAlertComponent` flow with confirmation, GPS, parallel dispatch
- **Sequence Diagram** → `alertController.triggerAlert()` implements all 9 steps
- **Collaboration Diagram** → Object interactions in `notificationService.dispatchEmergencyAlert()`

---

## 📁 Project Structure

```
means-project/
├── backend/               ← Node.js + Express.js API
│   ├── config/db.js
│   ├── controllers/       ← authController, userController, alertController,
│   │                         hospitalController, notificationController, adminController
│   ├── middleware/        ← authMiddleware (JWT), roleMiddleware (RBAC)
│   ├── models/            ← User, MedicalProfile, EmergencyAlert, Responder, AlertLog
│   ├── routes/            ← authRoutes, userRoutes, alertRoutes, hospitalRoutes,
│   │                         notificationRoutes, adminRoutes
│   ├── services/          ← notificationService (Twilio SMS), locationService (Google Maps)
│   ├── utils/             ← responseHelper
│   ├── .env
│   └── server.js
│
└── frontend/              ← Angular 16 SPA
    └── src/app/
        ├── core/          ← services, guards, interceptors
        ├── models/        ← TypeScript interfaces (mirrors Class Diagram)
        └── pages/
            ├── auth/      ← login, register
            ├── dashboard/ ← user dashboard
            ├── alert/     ← trigger-alert (SOS), alert-history
            ├── profile/   ← manage-profile, medical-info
            ├── admin/     ← admin-dashboard, approve-hospital
            └── responder/ ← responder-dashboard
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js >= 16
- MongoDB (local or Atlas)
- Angular CLI 16: `npm install -g @angular/cli@16`

### 1. Backend Setup
```bash
cd means-project/backend
npm install

# Edit .env file:
# - Set MONGO_URI to your MongoDB connection string
# - Set TWILIO_* credentials (or leave as-is for simulation mode)
# - Set GOOGLE_MAPS_API_KEY (optional — falls back gracefully)

npm run dev       # Development with nodemon
# OR
npm start         # Production
```

Backend runs at: **http://localhost:5000**
Health check: **http://localhost:5000/api/health**

### 2. Frontend Setup
```bash
cd means-project/frontend
npm install
npm start         # Runs with proxy to backend at localhost:5000
```

Frontend runs at: **http://localhost:4200**

---

## 🔑 API Endpoints

| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Any | Get current user |
| GET | `/api/users/:id` | User/Admin | Get profile |
| PUT | `/api/users/:id` | User | Update profile |
| GET | `/api/users/:id/medical` | User/Admin | Get medical profile |
| PUT | `/api/users/:id/medical` | User | Update medical info |
| POST | `/api/alerts` | User | **Trigger SOS alert** |
| PUT | `/api/alerts/:id/confirm` | User | Confirm alert |
| PUT | `/api/alerts/:id/cancel` | User | Cancel alert |
| GET | `/api/alerts/history/:userId` | User/Admin | Alert history |
| GET | `/api/alerts` | Admin/Responder | All alerts |
| PUT | `/api/alerts/:id/status` | Responder/Admin | Update alert status |
| GET | `/api/hospitals/nearest` | Any | Find nearest hospital |
| POST | `/api/hospitals` | Admin | Register hospital |
| PUT | `/api/hospitals/:id/approve` | Admin | Approve hospital |
| GET | `/api/admin/dashboard` | Admin | System stats |
| GET | `/api/admin/users` | Admin | All users |

---

## 👤 Test Accounts (create via /api/auth/register)

```json
{ "name": "Test User", "email": "user@means.com", "contact": "9876543210", "password": "password123", "role": "user" }
{ "name": "Admin", "email": "admin@means.com", "contact": "9876543211", "password": "password123", "role": "admin" }
{ "name": "Responder", "email": "responder@means.com", "contact": "9876543212", "password": "password123", "role": "responder" }
```

---

## 🗺️ State Diagram Implementation

The `EmergencyAlert.status` field enforces these transitions:

```
Idle (app standby)
  └─► Triggered (button pressed)
        └─► Confirming (anti-accidental prompt shown)
              ├─► Cancelled (user denies / 10s timeout)
              └─► Active (user confirms → GPS + Medical fetched)
                    └─► Notified (all parties SMS'd within 5s)
                          └─► Acknowledged (responder accepts)
                                └─► InProgress (response underway)
                                      └─► Resolved (emergency handled)
                                            └─► Archived (compliance log)
```

---

## 📱 SMS Configuration (Twilio)

1. Create a free account at https://www.twilio.com
2. Get your Account SID, Auth Token, and a Twilio phone number
3. Update `.env` with your credentials

Without credentials, the system runs in **simulation mode** — all SMS calls are logged to console.

---

## 🏥 Google Maps Integration

1. Get an API key from https://console.cloud.google.com
2. Enable: Geocoding API + Places API
3. Update `GOOGLE_MAPS_API_KEY` in `.env` and `environment.ts`

Without an API key, coordinates are displayed as decimal values and hospital search uses DB only.
