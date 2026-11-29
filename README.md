# StudyPlanner

StudyPlanner turns exams, homework, and Bac literature works into a day-by-day study timetable with breaks, deadline feasibility reporting, and immutable plan snapshots.

## Stack

- **Backend:** Python 3.12, uv, FastAPI, SQLAlchemy 2 async, asyncpg, PostgreSQL 16, Alembic, Pydantic v2.
- **Frontend:** React 19, TanStack Router in client-only SPA mode with Vite, TanStack Query, TanStack Table, Tailwind CSS, shadcn-style Radix primitives, Lucide icons.
- **Auth:** email + password, Argon2id, PyJWT, HttpOnly cookies, open registration.
- **Scheduler:** the combined A+B algorithm ported from `algorithm/study_algorithm.ipynb` into `backend/app/services/scheduler.py`.

The frontend is a true client-only SPA. It uses TanStack Router + Vite rather than TanStack Start; routing, query, table, and API behavior are unchanged.

## Quick start (full local stack)

```bash
cp .env.example .env
docker compose up --build
```

Open <http://localhost:3000> and register an account. The API runs migrations and seeds the Bac catalog automatically on startup.

Services:

- `web` — Nginx static SPA on <http://localhost:3000>, proxying `/api/` to the API.
- `api` — FastAPI on <http://localhost:8000>, docs at <http://localhost:8000/docs>.
- `db` — PostgreSQL 16 on `localhost:5432`, data in the `pgdata` volume.

## Local development

Run the database in Docker and the apps on the host:

```bash
cp .env.example .env
make install
make dev-db
make dev-api
```

In a second terminal:

```bash
make dev-web
```

Open <http://localhost:3000>. The Vite dev server proxies `/api/` to `http://localhost:8000`, so cookies stay first-party during development. The API reads `DATABASE_URL`/`CORS_ORIGINS` from the shell or the root `.env` when present.

## Tests and checks

```bash
make test        # creates the test database, runs backend pytest + frontend vitest
make lint        # Ruff, ESLint, TypeScript
make openapi     # regenerate backend/openapi.json and frontend/src/lib/api/schema.d.ts
make check-openapi
```

Backend tests use a real PostgreSQL database. `make test-db` creates `studyplanner_test` inside the compose database. The frontend test suite uses Vitest, React Testing Library, and MSW.

## API contract

`backend/openapi.json` is generated from FastAPI and is the single source of truth for the frontend. `openapi-typescript` writes `frontend/src/lib/api/schema.d.ts`; CI fails if either generated file drifts.

## Production deployment

The production stack is `compose.prod.yml`: `db`, `api`, `web`, and a scheduled `pg_dump` backup sidecar. Point Coolify at the repository, use `compose.prod.yml`, assign the public domain to `web`, and let Coolify terminate HTTPS.

Required production environment:

```text
ENVIRONMENT=production
POSTGRES_USER=studyplanner
POSTGRES_PASSWORD=<secret>
POSTGRES_DB=studyplanner
JWT_SECRET=<32+ random bytes>
FRONTEND_URL=https://study.example.com
TRUSTED_HOSTS=study.example.com
COOKIE_SECURE=true
CORS_ORIGINS=
ALLOW_REGISTRATION=true
ACCESS_TOKEN_TTL_MINUTES=15
REFRESH_TOKEN_TTL_DAYS=7
LOG_LEVEL=info
```

`DATABASE_URL` is assembled by Compose for the `api` service. Postgres has no published port. The `backup` service keeps 7 daily, 4 weekly, and 6 monthly backups in the `pgbackups` volume; restore-test them before relying on them.

## Security notes

- Cookies are `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`, with no `Domain`.
- Unsafe requests are checked against the configured frontend origin as a CSRF baseline.
- Login and registration are rate-limited at the Nginx layer.
- Refresh tokens rotate on every refresh and are stored hashed with their `jti`.
- There is no SMTP, OAuth, email verification, or self-service password reset. Maintainer reset:

```bash
cd backend
uv run python -m scripts.reset_password user@example.com
```

## Layout

```text
backend/    FastAPI app, scheduler, models, migrations, tests, OpenAPI export
frontend/   React SPA, API client, UI primitives, feature screens, tests
algorithm/  Reference notebook for the scheduler
rebeca/     Legacy Tkinter app kept as behavioral reference
```
