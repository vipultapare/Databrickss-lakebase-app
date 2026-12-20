# Planora Databricks Auth Troubleshooting

| Symptom / error | Likely cause | Fix |
|---|---|---|
| `Could not obtain a local Databricks OAuth token...` (401) | No dev/Bearer token and `databricks auth token` failed (not logged in, wrong host/profile) | Run `databricks auth login --host <DATABRICKS_HOST>`, set `DATABRICKS_CLI_PROFILE` if using a profile, or send `Authorization: Bearer <token>` / dev headers |
| `Missing Databricks Apps forwarded OBO headers` (401) | `AUTH_MODE=databricks-apps` but request lacks proxy headers | Access the app through Databricks Apps proxy or send `X-Forwarded-Access-Token` + `X-Forwarded-Email` for testing |
| `Provide X-Dev-Lakebase-Email alongside X-Dev-Lakebase-Token` (401) | Dev token sent without email and token is not a readable JWT with `email`/`sub` claim | Include `X-Dev-Lakebase-Email` (the Switch User modal sends both) |
| `Missing Authorization Bearer token` (401) in `databricks-oauth` | No bearer token | Send `Authorization: Bearer <token>`; full browser SSO redirect is not implemented yet |
| `Databricks token validation failed (SCIM /Me HTTP ...)` (401) | Token invalid/expired or SCIM unreachable | Re-authenticate; locally set `LOCAL_DEV_USER_EMAIL` fallback if SCIM is unavailable |
| `DATABRICKS_HOST is not configured on the backend` (401) | `.env` missing or malformed | Set `DATABRICKS_HOST` without trailing slash in `backend/.env` |
| `Failed to obtain Lakebase OAuth credential (HTTP ...)` (500) | User token lacks scopes, endpoint wrong, or workspace blocks credential exchange | Check token, `LAKEBASE_ENDPOINT` format `projects/.../branches/.../endpoints/...`, and that the user has workspace access |
| `Missing required environment variable: PG_HOST` (or `LAKEBASE_ENDPOINT`, `DATABRICKS_HOST`) | `backend/.env` incomplete | Copy `.env.example` and fill values |
| Warning `PG_HOST contains "-pooler"` | Pooler host used | Use the direct Lakebase compute host on port `5432`; per-user OAuth roles do not work through `-pooler` |
| Postgres auth failures / role does not exist | Lakebase OAuth role not created or missing `planora_app_user` grant | `SELECT databricks_create_role('<email>', 'USER'); GRANT planora_app_user TO "<email>";` |
| `[Databricks Auth] Identity not found. (SQLSTATE 22023)` from `databricks_create_role` | User is not in the Databricks workspace | Add the user to the workspace first, then create the role |
| `User "<email>" is not registered or active in planora.users` (403 on POST /projects) | No active row in `planora.users` for the signed-in email | Insert/activate the user row (default role `member`; manager/admin as needed) |
| `Only Admin or Manager roles can create new projects.` (403) | Caller role is `member` (RLS `projects_insert` / code `42501`) | Use an admin/manager role, or adjust `planora.users.role_id` |
| `Project code "..." already exists` (400) | Duplicate `projects.code` (Postgres `23505`) | Choose a new code; auto-generated codes use `PL-<100-999>` |
| `Project"/"Invalid dueDate format` (400) | `dueDate` unparseable by `new Date()` | Send ISO date string such as `2026-12-31` |
| Empty projects list for a restricted user | RLS working as designed: only owned/joined projects visible | Add `planora.project_members` row or verify role/ownership; do not disable RLS |
| 401/403 from browser but curl works | Dev token headers missing in localStorage or stale | Re-open Switch User and paste a fresh token; `apiFetch` reads `planora_dev_lakebase_auth` |
| Frontend `/api/...` returns 404 or proxy error | Backend not running on port 3000 or route missing | Start backend with `cd backend; npm run start:dev`; remember backend routes have no `/api` prefix |

## Quick verification steps

1. `GET http://localhost:3000/health` -> `{ status: "ok", ... }`.
2. `GET http://localhost:3000/auth/mode` -> `{ mode: "..." }`.
3. `GET http://localhost:3000/auth/me` with auth -> `{ email, displayName, authMode }` (no token).
4. `GET http://localhost:3000/health/db` with auth -> `pgCurrentUser`, `appRole`, `visibleProjectsCount`, `visibleTasksCount`.
5. Repeat step 4 as `member` and `admin` to confirm RLS differences.
