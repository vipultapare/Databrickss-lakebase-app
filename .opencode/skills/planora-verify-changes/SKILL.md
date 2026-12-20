---
name: Planora Verify Changes
description: Use before finishing or claiming completion of any Planora change. Lists the repo's real build, type-check, API smoke-test, and manual RLS verification steps, plus common failures to check, since no automated test or lint scripts exist.
---

# Planora Verify Changes

There are **no automated test or lint scripts** in this repo. Verification is builds plus manual checks. Only report a check as passing if you actually ran it.

## 1. Builds (always)

Frontend (repo root):

```powershell
npm run build
```

Runs `tsc -b && vite build`. Use this for any `src/` change.

Backend:

```powershell
npm --prefix backend run build
```

Compiles NestJS to `backend/dist`. Use this for any `backend/` change. (Equivalent: `cd backend; npm run build`.)

If the user only asks for a plan/explanation, builds are optional; for code changes, run the relevant build.

## 2. Environment sanity (before starting backend)

- `backend/.env` exists (it is gitignored). If not, copy from `backend/.env.example` and ask the user for real values.
- Check required vars: `DATABRICKS_HOST`, `LAKEBASE_ENDPOINT`, `PG_HOST` (direct host, **no `-pooler`**), `PG_PORT=5432`, `PG_DATABASE`, `PG_SCHEMA=planora`, `AUTH_MODE`.
- Never print secret values or commit `.env`.

## 3. Backend smoke tests

Start backend in one terminal:

```powershell
cd backend; npm run start:dev
```

Then check (PowerShell):

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/auth/mode
```

With auth (use one of: CLI token login, `Authorization: Bearer <token>`, or dev headers `X-Dev-Lakebase-Token` + `X-Dev-Lakebase-Email`):

```powershell
$h = @{ Authorization = "Bearer <token>" }
Invoke-RestMethod -Headers $h http://localhost:3000/auth/me
Invoke-RestMethod -Headers $h http://localhost:3000/health/db
```

- Backend routes have **no `/api` prefix**. `/api/...` is only the Vite dev proxy prefix used by the browser.
- `/health/db` should return `pgCurrentUser`, `appRole`, `visibleProjectsCount`, `visibleProjects`, `visibleTasksCount`.
- Test new endpoints following the `ProjectsController` pattern (`GET /projects`, `POST /projects` requires `{ name, category, ... }` and an active user row).

## 4. RLS / SQL checks (for DB changes or auth changes)

- Review edited migration files in `db/migrations/` for idempotency (`IF NOT EXISTS`, `CREATE OR REPLACE`, `DROP POLICY IF EXISTS`, guarded `CREATE ROLE`).
- Apply the migration in the Lakebase SQL Editor (or user's SQL runner) as owner, then run `db/tests/test_rls.sql` after replacing placeholder emails with real mapped users.
- Expected: `member` sees only owned/assigned projects, tasks, and private rows; `admin` sees all. Always `RESET ROLE;` after `SET ROLE`.
- Any new helper function must be `GRANT EXECUTE ... TO planora_app_user`.

## 5. Frontend manual checks

Start frontend (repo root):

```powershell
npm run dev
```

- Vite proxies `/api/*` -> `http://localhost:3000/*`; backend must be running.
- Use **Switch User** (`DevAuthModal`) with a Lakebase OAuth token + email to test a user's RLS-filtered data.
- Check the dashboard loads, project create flow works, and no console errors appear.
- Confirm Tailwind/MUI styling still renders as expected (do not remove `src/index.css` layer imports).

## 6. Common failures to check before reporting done

| Failure | Check |
|---|---|
| Backend 500 `Missing required environment variable` | `backend/.env` missing/incomplete |
| Backend 401 | Token/CLI login missing; `AUTH_MODE` headers mismatch |
| 403 `42501` on write | RLS policy / role restriction (expected for members creating projects) |
| 400 with validation message | DTO decorators and `forbidNonWhitelisted` rejecting undeclared fields |
| Frontend type error on `Project` | `src/types/project.ts` vs backend response shape mismatch |
| `PG_HOST contains "-pooler"` warning | Swap to direct Lakebase compute host |
| Duplicate project code | `23505` mapped to 400; regenerate code |

## 7. Reporting

- State exactly which commands/checks you ran and their outcomes.
- If you could not run a check (e.g. no Databricks credentials or no live Lakebase), say so explicitly instead of assuming it passed.
