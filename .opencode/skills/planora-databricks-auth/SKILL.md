---
name: Planora Databricks Auth
description: Use when working with Planora Databricks authentication, OAuth/OBO token exchange, AUTH_MODE, Lakebase connection settings, forwarded headers, workspace entitlements, or troubleshooting sign-in and database credential failures.
---

# Planora Databricks Auth

## Auth modes (`AUTH_MODE`)

Default is `local-cli`. Unknown values log a warning and fall back to `local-cli` (`AuthService.getAuthMode`).

| Mode | Use case | Identity resolution | Lakebase access |
|---|---|---|---|
| `local-cli` | Local dev / Databricks Free Edition | 1) `X-Dev-Lakebase-Token` (+ `X-Dev-Lakebase-Email` or email claim in JWT) -> direct DB token; 2) `Authorization: Bearer <token>`; 3) `databricks auth token --host <host>` / `--profile <DATABRICKS_CLI_PROFILE>` | Direct token used as Postgres password, or OBO token exchange |
| `databricks-apps` | Deployed in Databricks Apps | `X-Forwarded-Access-Token` (or bearer) + `X-Forwarded-Email`, optional `X-Forwarded-Preferred-Username` injected by Apps proxy | OBO token exchange |
| `databricks-oauth` | External Trial/Paid workspace (reserved) | `Authorization: Bearer <token>` verified via Databricks SCIM `/api/2.0/preview/scim/v2/Me` | OBO token exchange |

- `/auth/login` and `/auth/callback` currently throw `NotImplementedException` (reserved for `databricks-oauth`).
- Public endpoints: `GET /health`, `GET /auth/mode`. Guarded (`DatabricksAuthGuard`): `GET /auth/me`, `GET /health/db`, `GET/POST /projects`.

## OBO credential exchange

- Endpoint: `POST {DATABRICKS_HOST}/api/2.0/postgres/credentials`
- Headers: `Authorization: Bearer <user OBO access token>`, `Content-Type: application/json`
- Body: `{ "endpoint": LAKEBASE_ENDPOINT, "ttl": 3600 }`
- Response: `{ token, expire_time }` -> used as the per-user Postgres password for ~60 minutes; `expire_time` parsed if valid, otherwise now + 60m.
- Implemented in `backend/src/lakebase/lakebase.service.ts` (`generateDatabaseCredential`).

## Environment variables (`backend/.env.example`)

| Variable | Purpose |
|---|---|
| `PORT` | NestJS port, default `3000` |
| `CORS_ORIGIN` | Comma-separated allowed origins, default `http://localhost:5173` |
| `AUTH_MODE` | `local-cli` / `databricks-apps` / `databricks-oauth` |
| `DATABRICKS_HOST` | Workspace URL, no trailing slash |
| `DATABRICKS_CLI_PROFILE` | Optional CLI profile for `local-cli` |
| `LOCAL_DEV_USER_EMAIL` | Optional fallback when SCIM `/Me` is unavailable in local dev |
| `LAKEBASE_ENDPOINT` | `projects/<project_id>/branches/<branch_id>/endpoints/<endpoint_id>` |
| `PG_HOST` | **Direct** Lakebase compute host — must NOT contain `-pooler` |
| `PG_PORT` | `5432` |
| `PG_DATABASE` | `databricks_postgres` |
| `PG_SCHEMA` | `planora` |
| `DATABRICKS_CLIENT_ID` / `DATABRICKS_CLIENT_SECRET` / `DATABRICKS_REDIRECT_URI` | Reserved for `databricks-oauth` |

- Env files loaded: `backend/.env.local`, then `backend/.env` (`.env.local` takes precedence).
- Never commit `backend/.env` or real tokens; never expose tokens to the frontend or logs.

## Local dev flow

1. `databricks auth login --host https://<workspace>.cloud.databricks.com`.
2. Copy `backend/.env.example` -> `backend/.env` and fill workspace/Lakebase values.
3. `cd backend; npm run start:dev`.
4. Either rely on the CLI token, send `Authorization: Bearer <token>`, or use the UI **Switch User** modal (`DevAuthModal`) which stores a Lakebase OAuth token + role email in localStorage under `planora_dev_lakebase_auth`; `apiFetch` sends them as `X-Dev-Lakebase-Token` and `X-Dev-Lakebase-Email`.
5. Verify with `GET http://localhost:3000/health/db` (reports `pgCurrentUser`, `appRole`, RLS-filtered projects/tasks).

## Workspace and Lakebase setup rules

- End users who only use the app need **Consumer access ON**; keep **SQL / Workspace / Admin access OFF**.
- Users need **Workspace access ON** only if they must open the Lakebase UI to copy an OAuth token (local Switch User workflow).
- Add the user to the Databricks workspace **before** calling `SELECT databricks_create_role('<email>', 'USER'); GRANT planora_app_user TO "<email>";`.
- Map each user as OAuth role with `USER` (per-user OBO keeps `current_user` = email). Avoid `GROUP` OBO for per-user privacy.
- Lakebase app connections use direct compute host + port `5432`; never `-pooler`; never the owner/`BYPASSRLS` role.
- Local direct token note: in `LakebaseService`, when `directLakebaseToken` is present, Postgres connects as `username = user.email` with the direct token as password. The OAuth role for that email must exist and be granted `planora_app_user`.

## Implementation details to preserve

- `AuthService` caches CLI token (until expiry minus 5 min) and SCIM identity (30 min).
- `LakebaseService` caches per-email DataSources: OBO ones reused until 5 minutes before expiry; direct-token ones for 55 minutes and replaced if token hash changes; all destroyed on module destroy.
- Do not leak `accessToken`, `directLakebaseToken`, or DB credentials in responses, logs, or exceptions.

For error diagnosis, read `references/troubleshooting.md`.
