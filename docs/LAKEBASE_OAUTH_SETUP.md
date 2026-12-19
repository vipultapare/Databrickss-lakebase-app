# Planora — Databricks Lakebase OAuth & OBO Setup Guide

This document tracks the exact steps completed to prepare **Databricks Lakebase (PostgreSQL)** for **Databricks SSO**, **On-Behalf-Of (OBO) tokens**, and **Per-User Row-Level Security (RLS)** — plus the remaining steps queued next.

> **Security note:** Examples below use placeholder emails (`admin@company.com`, `member1@company.com`, `member2@company.com`). Never commit real secrets, tokens, or private credentials to GitHub.

---

## Target Authentication Flow

```mermaid
flowchart LR
    UI["Planora React UI"] -->|"1. Sign in via Databricks SSO (OAuth U2M)"| DBX["Databricks OAuth / OIDC"]
    DBX -->|"2. User Access Token (OBO)"| API["NestJS Backend (upcoming)"]
    API -->|"3. POST /api/2.0/postgres/credentials"| CRED["Lakebase Credentials API"]
    CRED -->|"4. Short-lived DB Token (60 min)"| API
    API -->|"5. Connect as user email + DB token (port 5432)"| PG["Lakebase Postgres (RLS via current_user)"]
```

> **Important Lakebase rules:**
> - Always connect via the **direct compute host on port `5432`** (not `-pooler`) when authenticating per-user OAuth roles.
> - Never run the application using the project/table owner role (which has `BYPASSRLS`).

---

## Progress Status

- [x] Create Lakebase project, branch, and `planora` schema
- [x] Create all 10 normalized tables & indexes (see [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md))
- [x] Seed `roles`, `job_titles`, and initial sample data (`users`, `projects`, `project_members`, `tasks`, `reminders`, `notifications`, `messages`, `time_logs`)
- [x] Invite app users to the Databricks workspace with **Consumer access only**
- [x] Enable `databricks_auth` extension and create `planora_app_user` (`NOLOGIN NOBYPASSRLS`)
- [x] Map Databricks users as OAuth Postgres roles (`databricks_create_role(..., 'USER')`) and grant `planora_app_user`
- [ ] Step 3: Create RLS helper functions (`current_app_user_id`, `is_admin_or_manager`, `has_project_access`)
- [ ] Step 4: Enable RLS and create table policies
- [ ] Step 5: Verify RLS using `SET ROLE`
- [ ] Step 6: Register Databricks OAuth App (SSO + `postgres` scope)
- [ ] Step 7: Build NestJS backend (SSO login, OBO credential exchange, Lakebase pool, REST APIs)

---

## Completed Setup Steps

### 1. Invite End Users to Databricks Workspace

For users who should **only open the Planora app and chat with shared Genie spaces** (without seeing notebooks, clusters, SQL Editor, or the Lakebase UI):

1. Open **Profile → Settings → Identity and access → Users → Add user**.
2. Set entitlements as follows:

| Entitlement | Setting | Reason |
|---|---|---|
| **Consumer access** | **ON** | Lets users open published apps and chat with shared Genie spaces |
| **Databricks SQL access** | **OFF** | Only needed to build/edit SQL queries or Genie spaces |
| **Workspace access** | **OFF** | Hides notebooks, clusters, jobs, files, and Lakebase editor |
| **Admin access** | **OFF** | Never grant workspace admin to regular end users |

> If a user has not been added to the Databricks workspace yet, `databricks_create_role` fails with:  
> `ERROR: [Databricks Auth] Identity not found. (SQLSTATE 22023)`

---

### 2. Enable `databricks_auth` & Create the Shared App Role

```sql
-- 1. Enable Databricks OAuth role support inside Lakebase
CREATE EXTENSION IF NOT EXISTS databricks_auth;

-- 2. Create a non-login, non-bypass permission role
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'planora_app_user') THEN
    CREATE ROLE planora_app_user NOLOGIN NOBYPASSRLS;
  END IF;
END $$;

-- 3. Grant minimal schema & table privileges
GRANT USAGE ON SCHEMA planora TO planora_app_user;
GRANT SELECT ON planora.roles, planora.job_titles TO planora_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  planora.users,
  planora.projects,
  planora.project_members,
  planora.tasks,
  planora.reminders,
  planora.notifications,
  planora.messages,
  planora.time_logs
TO planora_app_user;
```

---

### 3. Map Databricks Users to Lakebase OAuth Roles

```sql
SELECT databricks_create_role('member1@company.com', 'USER');
SELECT databricks_create_role('member2@company.com', 'USER');

GRANT planora_app_user TO "member1@company.com";
GRANT planora_app_user TO "member2@company.com";
```

#### Verification (UI & SQL)

In the Lakebase UI (**Project → Branch → Roles & Databases**), verify:
- Project owner role: **Auth type = `OAuth`**, System roles = `databricks_superuser`, System attributes include `BYPASSRLS`.
- `planora_app_user`: **Auth type = `No login`**, no elevated system attributes.
- App user roles: **Auth type = `OAuth`**, **no `BYPASSRLS`** (`-`).

Or verify via SQL:

```sql
SELECT rolname, rolcanlogin, rolbypassrls
FROM pg_roles
WHERE rolname IN ('planora_app_user', 'member1@company.com', 'member2@company.com')
ORDER BY rolname;

SELECT r.rolname AS member
FROM pg_roles r
JOIN pg_auth_members m ON m.member = r.oid
JOIN pg_roles g ON g.oid = m.roleid
WHERE g.rolname = 'planora_app_user'
ORDER BY r.rolname;
```

---

## Key Concepts Reference

### `'USER'` vs. `planora_app_user`
- **`'USER'`** is a Databricks **identity type keyword** passed to `databricks_create_role` (alternatives: `'SERVICE_PRINCIPAL'` or `'GROUP'`).
- **`planora_app_user`** is our **custom Postgres permission group** (`NOLOGIN NOBYPASSRLS`) holding shared table grants so we don't repeat `GRANT` statements for every user.

### Per-User OBO vs. Group OBO
- **Per-User OBO (`'USER'`):** `current_user` evaluates to the **individual user's email** (`member1@company.com`). Required for Planora because projects, tasks, notifications, messages, and time logs are user-specific — and compatible with both direct Postgres connections and Lakebase Data API.
- **Group OBO (`'GROUP'`):** `current_user` evaluates to the **group name**, not the individual email. Useful only when every member of a group shares identical row visibility.

### Automating New Users Later
Once the NestJS backend is built, admins will **not** need to run SQL manually for each new user. The backend's onboarding/Add Member endpoint will use a Service Principal to automatically:
1. Insert the user into `planora.users`.
2. Call `databricks_create_role('<email>', 'USER')` (or Lakebase Roles REST API `/api/2.0/postgres/projects/{project_id}/branches/{branch_id}/roles`).
3. Run `GRANT planora_app_user TO "<email>";`.

---

## Remaining Next Steps

1. **Create RLS helper functions:** `planora.current_app_user_id()`, `planora.is_admin_or_manager()`, and `planora.has_project_access(UUID)`.
2. **Enable RLS & policies** (`ENABLE ROW LEVEL SECURITY`, not `FORCE`) on `projects`, `project_members`, `tasks`, `reminders`, `notifications`, `messages`, and `time_logs`.
3. **Verify RLS** with `SET ROLE "member1@company.com";` vs admin.
4. **Register Databricks OAuth App** with `postgres` (and `sql`) scopes for SSO + OBO.
5. **Scaffold NestJS backend** for SSO login, OBO token exchange via `POST /api/2.0/postgres/credentials`, and Lakebase queries.
