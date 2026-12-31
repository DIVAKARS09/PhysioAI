# PhysioAI — AI-Assisted Physiotherapy & Rehabilitation Platform

PhysioAI is a clinician-supervised physiotherapy platform built with **React + Vite**, **Tailwind CSS v4**, **Node.js + Express 5**, **MySQL**, **Google MediaPipe Tasks Vision**, **Web Speech API (English & Tamil)**, and **jsPDF**.

> **Clinical Validation Notice:** AI movement tracking provides assistive movement guidance only and is not a medical diagnosis. All exercise rules and thresholds require review and clinical validation by qualified physiotherapists before real-patient deployment.

## Modes of Operation

1. **Local Demo Mode (default when `VITE_DEMO_MODE=true`):** Runs entirely in the browser with clearly labeled demonstration data stored in `localStorage`. Ideal for exploring patient, doctor, and admin portals without starting MySQL.
   - Patient: `patient@physio.ai` / `Password123`
   - Doctor: `doctor@physio.ai` / `Password123`
   - Admin: `admin@physio.ai` / `Password123`
2. **Live Full-Stack Mode (`VITE_DEMO_MODE=false`):** Connects to the modular Express v1 API and MySQL database.

## Setup & Execution

### 1. Environment Configuration
- Copy `.env.example` → `.env` (frontend).
- Copy `backend/.env.example` → `backend/.env` and configure `DB_*`, `JWT_SECRET`, and `CORS_ORIGIN`.

### 2. Backend & MySQL Migrations
```powershell
cd backend
npm install
npm run migrate   # Creates database and applies migrations 001 & 002
npm start         # Runs API on http://localhost:5000
```

### 3. Frontend
```powershell
npm install
npm run dev       # Runs Vite dev server on http://localhost:5173
```

## Verification Commands
```powershell
npm run build
npm run lint
npm --prefix backend test
node --test tests/aiEngine.test.js
```

## Documentation
- [API Reference](docs/API.md)
- SQL Migrations: `backend/migrations/001_initial_schema.sql` and `002_seed_reference_data.sql`
