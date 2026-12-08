# MEDIVO AI — Complete Full-Stack Project

An educational medical-report reader with a React + TypeScript frontend and FastAPI backend. It supports private per-user report records, PDF/image text extraction, optional Gemini-powered explanations, a clearly labeled demo mode, and downloadable analysis JSON.

> **Medical safety:** MEDIVO AI is informational only. It does not diagnose, prescribe, or replace a qualified healthcare professional. Always verify extracted values against the original report and consult your clinician.

## Included
- React/Vite/TypeScript dashboard, login/register, upload, report history, report detail, settings and admin overview screens.
- FastAPI REST API, JWT authentication, password hashing, SQLite local database (PostgreSQL-ready URL), SQLAlchemy models.
- PDF extraction with PyMuPDF; optional OCR via Tesseract + Pillow.
- Configurable Gemini API integration; no fabricated AI analysis when the key is absent.
- File validation, per-user report access checks, upload limits, rate limiting middleware, audit events, deletion.
- Synthetic sample report, Docker Compose, environment example, tests and start scripts.

## Requirements
- Python 3.11+
- Node.js 20+
- npm
- Optional: Tesseract OCR installed on your OS for scanned image/PDF OCR.
- Optional: Gemini API key for AI explanations.

## Quick start — macOS/Linux
```bash
cp .env.example .env
./start-backend.sh
```
In another terminal:
```bash
./start-frontend.sh
```
Open http://localhost:5173. Register an account or use demo mode from the login page.

## Quick start — Windows PowerShell
```powershell
Copy-Item .env.example .env
.\start-backend.ps1
```
In another terminal:
```powershell
.\start-frontend.ps1
```
Open http://localhost:5173.

The backend runs at http://localhost:8000 and API docs at http://localhost:8000/docs.

## Environment configuration
Edit `.env`:
- `SECRET_KEY`: replace with a long random secret before any deployment.
- `DATABASE_URL`: defaults to local SQLite. For PostgreSQL use e.g. `postgresql+psycopg://medivo:password@localhost:5432/medivo`.
- `GEMINI_API_KEY`: optional. Keep this on the backend only.
- `GEMINI_MODEL`: model name supported by your Google AI account.
- `UPLOAD_DIR`, `MAX_UPLOAD_MB`, `ACCESS_TOKEN_MINUTES`, `CORS_ORIGINS`.

### Gemini
1. Create an API key in Google AI Studio.
2. Put it in `GEMINI_API_KEY` in the backend `.env`.
3. Restart the backend. The API will return a clear setup status if the key is missing.
4. Never place the key in frontend `.env` or client-side code.

### Google OAuth
Google login is intentionally not represented as working until credentials and a verified OAuth callback flow are configured. This starter exposes the standard email/password flow only. Add OAuth using a maintained provider library and configure authorized origins/redirect URIs before enabling the button.

## Docker
```bash
docker compose up --build
```
Frontend: http://localhost:5173, backend: http://localhost:8000. For production, use managed PostgreSQL, HTTPS, private object storage, a secrets manager, backups and a security review.

## Tests
```bash
cd backend
python -m venv .venv
# activate the environment, then:
pip install -r requirements.txt
pytest
```
Frontend build:
```bash
cd frontend
npm install
npm run build
```

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me`
- `POST /api/reports/upload`, `GET /api/reports`, `GET /api/reports/{id}`, `DELETE /api/reports/{id}`
- `POST /api/analysis/{report_id}`, `GET /api/analysis/{report_id}`
- `GET /api/dashboard/summary`, `GET /api/admin/statistics`
- `GET /health`

All report endpoints require a bearer token. Admin statistics require an account with `is_admin=true` (set manually in the database for a trusted administrator).

## Important implementation notes
- Reference ranges are only used when printed in the uploaded report. This project does not invent universal ranges. Parsing is deliberately conservative and may miss complex layouts.
- The Gemini service receives extracted report text when enabled. Do not upload real patient records unless you have reviewed provider data-processing terms and applicable local law.
- Local development uses SQLite and local disk uploads. This is not a compliance certification or production healthcare deployment.
- Account deletion, password reset email delivery, email verification, Google OAuth, and production-grade background workers require deployment-specific services and are not falsely presented as complete.
