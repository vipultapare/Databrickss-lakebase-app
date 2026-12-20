---
name: Planora Project Guide
description: Start here for any task in the Planora repo. Use when asked to understand, explain, plan, or modify the project across the React frontend, NestJS backend, Lakebase PostgreSQL RLS, or Databricks OAuth/OBO. Routes to specialized Planora skills and lists authoritative paths, commands, and non-negotiable rules.
---

# Planora Project Guide

Planora is a Project Management & Team Performance Portal built incrementally:

- **Frontend:** React 19 + TypeScript + Vite + Material UI + Tailwind CSS v4 + Redux Toolkit + Recharts, in `src/`.
- **Backend:** NestJS 11 + TypeORM + PostgreSQL (`pg`), in `backend/`.
- **Database:** Databricks Lakebase (PostgreSQL) under schema `planora`, versioned SQL in `db/`.
- **Auth:** Databricks SSO / OBO per-user tokens. `AUTH_MODE` selects `local-cli` (default), `databricks-apps`, or `databricks-oauth` (reserved).

## Route to the right skill

| Task | Load skill |
|---|---|
| Frontend UI, components, styling, Redux, API client | `planora-frontend-ui` |
| NestJS modules, controllers, services, DTOs, entities, error mapping | `planora-backend-api` |
| SQL schema, migrations, RLS policies/helpers, role access | `planora-lakebase-sql` |
| OAuth/OBO flow, `AUTH_MODE`, headers, env vars, onboarding, entitlements | `planora-databricks-auth` |
| Builds, type-checks, endpoint smoke tests, RLS verification | `planora-verify-changes` |

## Repo map

```text
src/                      React frontend
  api/                    apiFetch wrapper + per-resource API modules
  components/common/      Reusable UI (Sidebar, Header, Modal, DevAuthModal, ...)
  components/dashboard/   Dashboard charts and modals
  data/                   Phase-1 mock data (INITIAL_PROJECTS/TASKS/TEAM)
  hooks/                  Custom hooks (useTimer)
  layouts/                MainLayout (Sidebar + Header + Toast)
  pages/                  DashboardPage, PlaceholderPage
  routes/                 AppRoutes route table
  store/                  Redux Toolkit store, uiSlice, workspaceSlice
  theme/                  MUI theme tokens
  types/                  Shared frontend types
  utils/                  Formatters, initials, CSV export
backend/                  NestJS API
  src/auth/               AuthService/Controller, guard, @CurrentUser
  src/lakebase/           Global LakebaseService (per-user TypeORM DataSources)
  src/health/             /health and /health/db
  src/projects/           /projects GET/POST
  src/entities/           10 TypeORM entities (registered in PLANORA_ENTITIES)
  .env.example            Backend env template
db/
  migrations/             001_schema, 002_oauth_roles, 003_rls_functions, 004_rls_policies, 005 template
  tests/test_rls.sql      Manual SET ROLE verification script
docs/                     DATABASE_SCHEMA.md, LAKEBASE_OAUTH_SETUP.md
```

## Request lifecycle

1. Browser calls `apiFetch('/projects')` in `src/api/client.ts`.
2. `apiFetch` prefixes `/api` and attaches dev credential headers from localStorage if present.
3. Vite dev proxy forwards `/api/*` -> `http://localhost:3000/*` (strips `/api`).
4. Backend `DatabricksAuthGuard` resolves an `AuthUserContext` (email + user token + mode).
5. Controller passes `@CurrentUser()` to the service. The service gets a per-user TypeORM Repository/DataSource from `LakebaseService`.
6. Postgres enforces RLS policies for `planora_app_user`, with `current_user` equal to the user email.
7. Backend maps entities to the frontend response shape and returns JSON.

## Non-negotiable rules

- Use the **direct Lakebase compute host on port `5432`**. `PG_HOST` must NOT contain `-pooler`.
- All DB access goes through `LakebaseService` using the signed-in user's context. Never use the project owner role or a `BYPASSRLS` role for app queries.
- Never create a new DataSource/pool in a feature service. Never log or return `accessToken`, DB tokens, or secrets to the browser.
- TypeORM has `synchronize: false`. Schema changes go in idempotent numbered files under `db/migrations/`.
- Validate request bodies with `class-validator` DTOs. The global `ValidationPipe` has `whitelist`, `forbidNonWhitelisted`, and `transform` enabled.
- Never commit `backend/.env`; keep only placeholders in docs and `.env.example`.
- There are no automated test or lint scripts. Do not claim tests passed. Run builds and the manual checks in `planora-verify-changes`.
- Mock data still seeds `workspaceSlice` initial state. Only `projects` GET/POST are wired to the backend so far; do not assume other REST APIs exist.

## Commands

Frontend (repo root):

- `npm run dev` — Vite dev server (expects backend on port 3000)
- `npm run build` — `tsc -b && vite build`

Backend:

- `cd backend; npm run start:dev` — NestJS watch mode
- `npm --prefix backend run build` — compile to `backend/dist`

Before running the backend locally, copy `backend/.env.example` to `backend/.env` and fill real values.

## Current status

- **Complete:** Phase 1 dashboard UI, Lakebase schema + RLS, NestJS auth/OBO + `/health/db`, Projects GET/POST API, DevAuthModal Switch User flow.
- **Next in roadmap:** REST APIs for tasks, time-logs, reminders, notifications, messages, and users; replace mock data with live APIs; deploy with `AUTH_MODE=databricks-apps`.
- Placeholder routes exist for `/projects`, `/tasks`, `/calendar`, `/analytics`, `/team`, `/settings`.

For deeper architecture details, read `references/architecture.md` when modifying cross-layer flows or onboarding to the codebase.
