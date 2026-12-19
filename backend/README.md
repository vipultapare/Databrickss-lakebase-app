# Planora Backend (NestJS + Databricks OBO + Lakebase)

This service handles **Databricks authentication**, **On-Behalf-Of (OBO) Lakebase credential exchange** (`POST /api/2.0/postgres/credentials`), and **per-user PostgreSQL queries under Row-Level Security (RLS)**.

---

## Supported Authentication Modes (`AUTH_MODE`)

| Mode | When to Use | How the User Token Is Obtained |
|---|---|---|
| `local-cli` | Local testing on **Databricks Free Edition** | Uses `databricks auth token` (from `databricks auth login`) or an `Authorization: Bearer <token>` header |
| `databricks-apps` | Deployed inside **Databricks Apps** | Reads `X-Forwarded-Access-Token` and `X-Forwarded-Email` injected by Databricks Apps proxy |
| `databricks-oauth` | External **Trial / Paid** workspace | Reserved for custom OAuth SSO (`/auth/login` → `/auth/callback`) via Account Console |

---

## Local Setup (Databricks Free Edition)

1. Copy the environment template:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Fill in your Lakebase details inside `.env` (never commit `.env`):
   - `DATABRICKS_HOST` — your workspace URL (no trailing slash)
   - `LAKEBASE_ENDPOINT` — `projects/<project_id>/branches/<branch_id>/endpoints/<endpoint_id>`
   - `PG_HOST` — **direct** Lakebase Postgres host (**no `-pooler` suffix**)
   - `PG_PORT` — `5432`
   - `PG_DATABASE` — `databricks_postgres`
3. Sign in locally via Databricks CLI SSO:
   ```powershell
   databricks auth login --host https://<your-workspace>.cloud.databricks.com
   ```
4. Start NestJS in watch mode:
   ```powershell
   npm run start:dev
   ```

---

## Verification Endpoints

| Method & Path | Auth Required | What It Verifies |
|---|---|---|
| `GET /health` | No | NestJS server is running |
| `GET /auth/mode` | No | Active `AUTH_MODE` |
| `GET /auth/me` | Yes | Resolves Databricks email from OBO/CLI token (token is never returned) |
| `GET /health/db` | Yes | Exchanges OBO token → connects to Lakebase as `current_user` → returns RLS-filtered `visibleProjects` and `visibleTasksCount` |

To test as another user via Postman/curl, pass their Databricks OAuth token in:
```http
Authorization: Bearer <user-oauth-token>
```
