# API reference

Interactive OpenAPI docs: `http://localhost:8000/docs`

All routes under `/api` except register/login require `Authorization: Bearer <access_token>` unless stated.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Client token discard acknowledgement |
| GET | `/api/users/me` | Current profile |
| PUT | `/api/users/me` | Update full name |
| POST | `/api/reports/upload` | Upload PDF/JPG/PNG |
| GET | `/api/reports` | List own reports |
| GET | `/api/reports/{id}` | Own report detail + extracted text |
| DELETE | `/api/reports/{id}` | Delete own report |
| POST | `/api/analysis/{id}` | Generate analysis |
| GET | `/api/analysis/{id}` | Retrieve saved analysis |
| GET | `/api/dashboard/summary` | User dashboard metrics |
| GET | `/api/admin/statistics` | Aggregate admin metrics |
| GET | `/health` | Health/config status |
