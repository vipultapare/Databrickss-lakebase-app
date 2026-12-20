# Planora — Project Management & Team Performance Portal

A modern, responsive SaaS **Project Management & Team Performance Portal** built incrementally with **React, TypeScript, Vite, Material UI, Tailwind CSS v4, Redux Toolkit, Recharts, and Lucide React**.

Future phases will integrate a **NestJS** backend with **Databricks SSO (OAuth / OBO)**, **Lakebase (PostgreSQL)** with **Row-Level Security (RLS)**, **Unity Catalog**, and **Databricks Genie AI**.

---

## Documentation

- **[Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)** — All 10 normalized `planora` Lakebase tables, Mermaid ER diagram, design decisions, and full DDL.
- **[Lakebase OAuth & OBO Setup Guide](docs/LAKEBASE_OAUTH_SETUP.md)** — Databricks workspace entitlements, `databricks_auth`, `planora_app_user`, per-user OAuth roles, and OBO architecture.
- **[Database Migrations & RLS](db/README.md)** — Idempotent SQL migrations (`001`–`004`), `effective_user_email()` helper, and RLS test script.
- **[Backend Setup & Verification](backend/README.md)** - NestJS OBO credential exchange, `AUTH_MODE` options, and `/health/db` verification.
- **[Deploy to Databricks Apps from GitHub](docs/DEPLOY_DATABRICKS_APPS.md)** - Free Edition walkthrough (GitHub Actions + PAT, Git-backed app, no code uploaded to the workspace) plus the paid-workspace OIDC/bundle path.

---

## Phase 1 Tech Stack (Frontend)

- **Framework:** React 19 + TypeScript + Vite
- **UI & Styling:** Material UI (MUI) + Tailwind CSS v4 (CSS Cascade Layers without Preflight conflicts)
- **State Management:** Redux Toolkit (`react-redux`)
- **Routing:** React Router
- **Charts:** Recharts
- **Icons:** Lucide React

---

## Project Structure

```text
backend/             # NestJS API (AuthModule, LakebaseModule OBO pools, HealthModule)
db/
├── migrations/      # 001_schema, 002_oauth_roles, 003_rls_functions, 004_rls_policies
└── tests/           # test_rls.sql verification script
src/
├── api/             # Fetch wrapper with /api proxy & local dev token headers
├── components/
│   ├── common/      # Reusable UI components (Sidebar, Header, DevAuthModal, Modal, ...)
│   └── dashboard/   # Dashboard charts, Time Tracker, and modal workflows
├── data/            # Phase 1 mock data (being replaced by Lakebase APIs)
├── hooks/           # Custom hooks (e.g., useProductivityTimer)
├── layouts/         # MainLayout (collapsible Sidebar + Header + Toast Snackbar)
├── pages/           # DashboardPage and placeholder views for future phases
├── routes/          # AppRoutes configuration
├── store/           # Redux Toolkit store, typed hooks, uiSlice, workspaceSlice
├── theme/           # Centralized MUI theme tokens
├── types/           # Shared TypeScript interfaces
└── utils/           # Pure helpers (time formatter, initials, CSV export)
docs/
├── DATABASE_SCHEMA.md
└── LAKEBASE_OAUTH_SETUP.md
```

---

## Local vs. Deployed Authentication & RLS

| Aspect | Local Development (`AUTH_MODE=local-cli`) | Deployed in Databricks Apps (`AUTH_MODE=databricks-apps`) |
|---|---|---|
| **Login Screen** | None required — uses `databricks auth login` CLI token by default | **Automatic Databricks SSO** screen handled by Databricks Apps proxy before the app loads |
| **Switching Users** | Use the **Switch User** button in the top-right header (`DevAuthModal`) to paste a user's **Copy OAuth token** from Lakebase Connection Details | Disabled automatically; each user is authenticated via their own Databricks SSO session |
| **How NestJS Connects to Lakebase** | CLI OBO token (exchanged via `/api/2.0/postgres/credentials`) **or** direct Lakebase token via `X-Dev-Lakebase-Token` / `X-Dev-Lakebase-Email` | Reads `X-Forwarded-Access-Token` & `X-Forwarded-Email` → exchanges for 60-min Lakebase DB token → connects as user email |
| **RLS Identity** | `planora.effective_user_email()` resolves `session_user` (or `SET ROLE`) safely inside `SECURITY DEFINER` helpers | `planora.effective_user_email()` resolves `session_user` (the signed-in Databricks user's email) |
| **Workspace Entitlements** | Users need **Workspace access: On** only if they need to open Lakebase UI to copy an OAuth token | End users only need **Consumer access: On** (Workspace/SQL/Admin access stay **Off**) |

---

## Running Locally

1. **Start the NestJS Backend** (configure `backend/.env` from `backend/.env.example` first):
   ```bash
   cd backend
   npm install
   npm run start:dev
   ```
2. **Start the React Frontend** (Vite proxies `/api/*` → `http://localhost:3000`):
   ```bash
   npm install
   npm run dev
   ```
3. **Test Per-User RLS in the Browser:**
   - Click **Switch User** in the top-right header, paste a user's **Copy OAuth token** from Lakebase Connection Details (and optional Role email), and click **Connect & Verify RLS** to inspect `pgCurrentUser`, `appRole`, and RLS-filtered projects/tasks via `GET /api/health/db`.

Build and type-check for production:

```bash
npm run build
npm --prefix backend run build
```

---

## Adding a Project Manager with Single-Project Access (SQL)

Run in **Lakebase SQL Editor** as the project owner (after adding the user in **Databricks Workspace → Users**):

```sql
-- 1. Map Databricks user as a Lakebase OAuth role (no BYPASSRLS)
SELECT databricks_create_role('<manager_email@gmail.com>', 'USER');
GRANT planora_app_user TO "<manager_email@gmail.com>";

-- 2. Add to planora.users with role = 'manager' (can_view_all = FALSE)
INSERT INTO planora.users (email, full_name, role_id, is_active)
SELECT '<manager_email@gmail.com>', '<Full Name>', r.id, TRUE
FROM planora.roles r
WHERE r.code = 'manager'
ON CONFLICT (email) DO UPDATE
SET role_id = EXCLUDED.role_id, full_name = EXCLUDED.full_name, is_active = TRUE;

-- 3. Grant access to ONLY ONE project (e.g., PL-01)
INSERT INTO planora.project_members (project_id, user_id, project_role)
SELECT p.id, u.id, 'editor'
FROM planora.projects p
JOIN planora.users u ON lower(u.email) = lower('<manager_email@gmail.com>')
WHERE p.code = 'PL-01'
ON CONFLICT (project_id, user_id) DO UPDATE
SET project_role = EXCLUDED.project_role;
```

---

## Current Phase Status

- **Phase 1 (Complete):** Frontend shell, reusable component library, Redux Toolkit state, and interactive Project Management Dashboard.
- **Database & RLS (Complete):** Normalized Lakebase schema (10 tables), `planora_app_user` role, per-user OAuth mappings, multi-manager RLS (`db/migrations/001`–`004` with `effective_user_email()` using `session_user`), and automatic `projects.progress` trigger.
- **Backend Auth & Lakebase OBO (Complete):** NestJS `AuthModule` (`local-cli`, `databricks-apps`, local direct Lakebase token override), `LakebaseService` per-user pools, `HealthModule` (`/health`, `/health/db`), and React **Switch User** modal.
- **Next:** Build feature REST APIs (`projects`, `tasks`, `time-logs`, `reminders`, `notifications`, `messages`, `users`), replace mock data in `src/` with live API calls, and deploy to Databricks Apps (`AUTH_MODE=databricks-apps`).
