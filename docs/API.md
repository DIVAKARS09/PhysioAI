# PhysioAI REST API Documentation (v1)

Base URL: `VITE_API_URL` (default `http://localhost:5000/api/v1`)

All protected endpoints require header:
```http
Authorization: Bearer <jwt_token>
```

Standard response format:
```json
{ "ok": true, "data": { ... }, "meta": { "page": 1, "limit": 20 } }
{ "ok": false, "error": "Human-readable error message" }
```

## Health
- `GET /health` — Service status check (public).

## Authentication & Consent
- `POST /auth/register` — Register `patient` or `doctor` with consent record & email verification token generation.
- `POST /auth/login` — Authenticate and receive JWT token (`HS256`, issuer `physioai-api`).
- `GET /auth/me` — Current authenticated user profile.
- `POST /auth/verify-email` — Consume one-time email verification token.
- `POST /auth/forgot-password` — Queue password recovery token (enumeration-safe response).
- `POST /auth/reset-password` — Consume password reset token and update password hash.
- `GET /auth/consents` / `POST /auth/consents` — Record and inspect user consent records.

## Clinical Workflows (RBAC Enforced)
- `GET /doctor/patients?search=&page=&limit=` — Doctors receive only actively assigned patients; admins receive all.
- `GET /patients/:patientId/summary` — Profile, medical profile, plans, health logs, sessions, and AI assessments with source labels.
- `PUT /patients/:patientId/medical-profile` — Update medical history & baseline assessment (`doctor`, `admin`).
- `POST /health-logs` — Record patient-reported pain (0–10), fatigue (0–10), swelling, and notes. No fabricated compliance score.

## Exercise Library & Treatment Plans
- `GET /categories` — 10 anatomical and mobility regions.
- `GET /exercises?category=&search=` — Active exercise catalog.
- `POST /exercises` — Create clinician-managed exercise (`doctor`, `admin`).
- `POST /treatment-plans` — Create a new versioned treatment plan for an assigned patient (`doctor`, `admin`). Previous active plan is archived automatically.
- `GET /patients/:patientId/treatment-plans` — View active & historical plans with enriched exercises.
- `POST /sessions` — Persist completed exercise session + `ai_movement_assessments`.

## Scheduling, Messaging & Notifications
- `GET /appointments` / `POST /appointments` — In-clinic, follow-up, and teleconsultation visits.
- `GET /messages/:peerId` / `POST /messages` — Secure clinician-patient messaging.
- `GET /notifications` / `PUT /notifications/:id/read` — Notification centre.

## Administrator
- `GET /admin/users` — List all accounts (`admin`).
- `POST /admin/assignments` — Assign a patient to a doctor (`admin`).
- `GET /admin/audit-logs` — Read system audit trail (`admin`).
- `GET /admin/settings` — Read application settings (`admin`).
