# Planora Architecture Reference

## System layers

```text
React UI (src/)
  apiFetch -> /api/* (Vite proxy strips /api in dev)
    -> NestJS (backend/, port 3000, no global route prefix)
      -> DatabricksAuthGuard (AuthService)
      -> LakebaseService (per-user DataSource, keyed by email)
        -> Lakebase PostgreSQL (schema planora, RLS as planora_app_user)
```

## Authentication modes

| `AUTH_MODE` | Where used | Identity source | Lakebase credential |
|---|---|---|---|
| `local-cli` (default) | Local dev / Free Edition | `X-Dev-Lakebase-Token` + `X-Dev-Lakebase-Email`, else `Authorization: Bearer`, else `databricks auth token` CLI | Dev token used directly as DB password, otherwise OBO exchange |
| `databricks-apps` | Deployed in Databricks Apps | `X-Forwarded-Access-Token` + `X-Forwarded-Email` headers injected by proxy | `POST {DATABRICKS_HOST}/api/2.0/postgres/credentials` with the forwarded token |
| `databricks-oauth` | Trial/Paid external SSO (reserved) | `Authorization: Bearer` verified via SCIM `/Me` | OBO exchange; `/auth/login` and `/auth/callback` are currently `NotImplementedException` |

## Backend modules

- `AppModule`: loads `ConfigModule` (`.env.local`, `.env`), `LakebaseModule` (global), `AuthModule` (global), `HealthModule`, `ProjectsModule`.
- `LakebaseService`:
  - Caches one TypeORM `DataSource` per user email in memory.
  - OBO DataSource reused until 5 minutes before credential expiry; dev direct-token datasource cached 55 minutes and recreated when token hash changes.
  - `getRepository(user, Entity)` and `queryAsUser(user, sql, params)` are the only supported DB entry points.
  - `evictUserDataSource(user)` drops the cached pool; called on query failures.
  - `onModuleDestroy` destroys all cached datasources.
- `AuthService`: resolves `AuthUserContext` (`email`, optional `displayName`, `accessToken`, optional `directLakebaseToken`, `mode`). Caches identity from SCIM `/Me` for 30 min and CLI token until expiry minus 5 min. `accessToken` must never leave the server.
- `HealthController`: `GET /health` (public), `GET /health/db` (guarded — returns `pgCurrentUser`, `appRole`, visible projects/tasks counts).
- `AuthController`: `GET /auth/mode` (public), `GET /auth/me` (guarded), `/auth/login` and `/auth/callback` (reserved).
- `ProjectsController`: `GET /projects` and `POST /projects` (guarded). `POST` requires the caller to exist and be active in `planora.users`; owner must be admin/manager per RLS. Maps Postgres `42501` to 403 and `23505` to 400.

## Database tables (schema `planora`)

| Table | Notes |
|---|---|
| `roles` | `code` (`admin`, `manager`, `member`), `can_view_all` (true only for admin). Read-only for app users. |
| `job_titles` | Lookup names. Read-only for app users. |
| `users` | App profile keyed by `email` matching Databricks SSO email; `role_id`, optional `job_title_id`, `avatar_url`, `is_active`. No RLS enabled. |
| `projects` | `code` unique, `owner_id`, `category`, status/priority CHECKs, `progress` 0-100 maintained by trigger. |
| `project_members` | Composite PK `(project_id, user_id)`, `project_role` in `owner`, `editor`, `contributor`, `viewer`. Drives multi-manager RLS. |
| `tasks` | `task_code` unique, `project_id`, nullable `assignee_id`, status/priority CHECKs, `estimated_hours` numeric, `completed_at`. |
| `reminders` | Optional `project_id`, `reminder_type` in `meeting`, `deadline`, `review`, `starts_at`/`ends_at`, `created_by`. |
| `notifications` | Private per `user_id`, `notif_type` in `project`, `task`, `meeting`, `is_read`. |
| `messages` | Private between `sender_id` and `recipient_id`, optional `project_id`, `is_read`. |
| `time_logs` | Own time entries: `user_id`, optional `project_id`/`task_id`, `started_at`/`ended_at`, `duration_secs`, `is_running`. |

## Frontend state flow

- `uiSlice`: active modal (`ActiveModalType`), sidebar/UI toggles, notifications/toasts (inspect file for exact fields).
- `workspaceSlice`: projects/tasks/team arrays, filters, `selectedProjectId`/`selectedTaskId`, `projectsLoading`, `projectsError`.
  - Initial state comes from `src/data/mockProjectData.ts`.
  - `loadProjects` thunk calls `fetchProjects()`; fulfilled replaces `projects`.
  - `createProjectAsync` thunk calls `createProjectApi(payload)`; fulfilled prepends the created project.
  - Local reducers (`addProject`, `updateProjectStatus`, `addTask`, `updateTaskStatus`, `addTeamMember`) still exist for Phase 1 mock interactions.
- Vite proxy config in `vite.config.ts`: target `http://localhost:3000`, `changeOrigin: true`, rewrite strips leading `/api`.

## Important file references

- Frontend API client + dev auth storage: `src/api/client.ts`
- Projects API wrapper: `src/api/projects.ts`
- Workspace Redux slice: `src/store/workspaceSlice.ts`
- UI slice: `src/store/uiSlice.ts`
- Routes: `src/routes/AppRoutes.tsx`
- Dev switch-user modal: `src/components/common/DevAuthModal.tsx`
- Backend auth: `backend/src/auth/auth.service.ts`, `auth.controller.ts`, `databricks-auth.guard.ts`, `current-user.decorator.ts`
- Lakebase pool manager: `backend/src/lakebase/lakebase.service.ts`
- Project API: `backend/src/projects/projects.controller.ts`, `projects.service.ts`, `dto/create-project.dto.ts`
- Entities: `backend/src/entities/*.entity.ts`, registered via `PLANORA_ENTITIES` in `backend/src/entities/index.ts`
- Migrations: `db/migrations/001_schema.sql` ... `005_future_group_rls_template.sql`
- Docs: `docs/DATABASE_SCHEMA.md`, `docs/LAKEBASE_OAUTH_SETUP.md`, `backend/README.md`, `db/README.md`

## Roadmap phases (from README and routes)

1. Phase 1 (done): frontend shell, reusable components, Redux state, interactive dashboard.
2. Phase 2: Projects workspace (full portfolio/boards/timelines) — `/projects` route is placeholder.
3. Phase 3: Task management — `/tasks` placeholder.
4. Phase 4: Project calendar — `/calendar` placeholder.
5. Phase 5: Team & delivery analytics (including Databricks Genie AI) — `/analytics` placeholder.
6. Phase 6: Team directory — `/team` placeholder.
7. Settings — `/settings` placeholder.
