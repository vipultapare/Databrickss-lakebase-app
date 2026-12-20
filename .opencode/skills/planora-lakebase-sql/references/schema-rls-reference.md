# Planora Lakebase Schema & RLS Quick Reference

## Tables (schema `planora`)

### `roles`
`id uuid PK`, `code text UNIQUE` (`admin | manager | member`), `name text`, `description text default ''`, `can_view_all boolean default FALSE`, `created_at timestamptz default now()`

### `job_titles`
`id uuid PK`, `name text UNIQUE`

### `users`
`id uuid PK`, `email text UNIQUE` (matches Databricks SSO email), `full_name text`, `role_id uuid FK -> roles.id`, `job_title_id uuid FK -> job_titles.id` (nullable), `avatar_url text` (nullable), `is_active boolean default TRUE`, `created_at timestamptz default now()`
- No RLS enabled. Grants: SELECT/INSERT/UPDATE/DELETE for `planora_app_user` (plus helpers rely on active rows).

### `projects`
`id uuid PK`, `code text UNIQUE`, `name text`, `owner_id uuid FK -> users.id`, `category text` (no CHECK), `status text default 'In Progress' CHECK (Completed, In Progress, Pending, At Risk)`, `priority text default 'Medium' CHECK (Low, Medium, High, Urgent)`, `progress smallint default 0 CHECK (0..100)`, `due_date date` (nullable), `description text default ''`, `created_at timestamptz`, `updated_at timestamptz`

### `project_members`
Composite PK `(project_id, user_id)`; `project_id uuid FK -> projects.id ON DELETE CASCADE`, `user_id uuid FK -> users.id ON DELETE CASCADE`, `project_role text default 'contributor' CHECK (owner, editor, contributor, viewer)`, `added_at timestamptz default now()`

### `tasks`
`id uuid PK`, `task_code text UNIQUE`, `title text`, `project_id uuid FK -> projects.id ON DELETE CASCADE`, `assignee_id uuid FK -> users.id` (nullable), `status text default 'In Progress' CHECK (Completed, In Progress, Pending, At Risk)`, `priority text default 'Medium' CHECK (Low, Medium, High, Urgent)`, `due_date date` (nullable), `estimated_hours numeric(6,2) default 0`, `description text default ''`, `completed_at timestamptz` (nullable), `created_at timestamptz`, `updated_at timestamptz`

### `reminders`
`id uuid PK`, `project_id uuid FK -> projects.id ON DELETE CASCADE` (nullable), `title text`, `subtitle text default ''`, `reminder_type text CHECK (meeting, deadline, review)`, `starts_at timestamptz`, `ends_at timestamptz` (nullable), `notes text default ''`, `created_by uuid FK -> users.id` (nullable), `created_at timestamptz`

### `notifications`
`id uuid PK`, `user_id uuid FK -> users.id ON DELETE CASCADE`, `title text`, `subtitle text default ''`, `notif_type text CHECK (project, task, meeting)`, `is_read boolean default FALSE`, `created_at timestamptz`

### `messages`
`id uuid PK`, `sender_id uuid FK -> users.id`, `recipient_id uuid FK -> users.id`, `project_id uuid FK -> projects.id ON DELETE SET NULL` (nullable), `body text`, `is_read boolean default FALSE`, `created_at timestamptz`

### `time_logs`
`id uuid PK`, `user_id uuid FK -> users.id ON DELETE CASCADE`, `project_id uuid FK -> projects.id ON DELETE SET NULL` (nullable), `task_id uuid FK -> tasks.id ON DELETE SET NULL` (nullable), `started_at timestamptz default now()`, `ended_at timestamptz` (nullable), `duration_secs integer default 0`, `is_running boolean default FALSE`

## Indexes
`idx_tasks_project_id`, `idx_tasks_assignee_id`, `idx_tasks_status`, `idx_proj_members_user` (on `project_members(user_id)`), `idx_notifications_user` (`user_id, is_read`), `idx_time_logs_user` (`user_id, is_running`).

## Roles & privileges (`002_oauth_roles.sql`)
- `CREATE EXTENSION IF NOT EXISTS databricks_auth;`
- `planora_app_user NOLOGIN NOBYPASSRLS`
- `GRANT USAGE ON SCHEMA planora TO planora_app_user`
- `GRANT SELECT ON planora.roles, planora.job_titles TO planora_app_user`
- `GRANT SELECT, INSERT, UPDATE, DELETE ON planora.users, projects, project_members, tasks, reminders, notifications, messages, time_logs TO planora_app_user`
- Per-user OAuth roles: `databricks_create_role('<email>', 'USER')` + `GRANT planora_app_user TO "<email>"`.

## Helper functions (all `STABLE SECURITY DEFINER`, `SET search_path = planora, pg_temp`)

| Function | Returns | Logic |
|---|---|---|
| `effective_user_email()` | text | `lower(COALESCE(NULLIF(current_setting('role', true), 'none'), session_user))` (not SECURITY DEFINER) |
| `current_app_user_id()` | uuid | active `users.id` where `lower(email) = effective_user_email()` |
| `has_role(p_role_code text)` | boolean | active user joins role whose `code = p_role_code` |
| `is_admin_or_manager()` | boolean | active user's role has `can_view_all = TRUE` |
| `has_project_access(p_project_id uuid)` | boolean | `is_admin_or_manager()` OR project owner OR `project_members` member |
| `can_manage_project(p_project_id uuid)` | boolean | `is_admin_or_manager()` OR project owner OR member with role `owner`/`editor` |

All granted `EXECUTE` to `planora_app_user`.

## RLS policies (`004_rls_policies.sql`)

RLS enabled on: `projects`, `project_members`, `tasks`, `reminders`, `notifications`, `messages`, `time_logs`.

| Table | Policy | Command | Rule |
|---|---|---|---|
| projects | `projects_select` | SELECT | `has_project_access(id)` |
| projects | `projects_insert` | INSERT | `has_role('admin')` OR (`has_role('manager')` AND `owner_id = current_app_user_id()`) |
| projects | `projects_update` | UPDATE | USING + WITH CHECK `can_manage_project(id)` |
| projects | `projects_delete` | DELETE | `can_manage_project(id)` |
| project_members | `proj_members_select` | SELECT | `has_project_access(project_id)` |
| project_members | `proj_members_write` | ALL | USING + WITH CHECK `can_manage_project(project_id)` |
| tasks | `tasks_select` | SELECT | `has_project_access(project_id)` OR `assignee_id = current_app_user_id()` |
| tasks | `tasks_insert` | INSERT | `can_manage_project(project_id)` |
| tasks | `tasks_update` | UPDATE | USING + WITH CHECK `can_manage_project(project_id)` OR `assignee_id = current_app_user_id()` |
| tasks | `tasks_delete` | DELETE | `can_manage_project(project_id)` |
| reminders | `reminders_select` | SELECT | `project_id IS NULL` OR `has_project_access(project_id)` OR `created_by = current_app_user_id()` |
| reminders | `reminders_write` | ALL | `is_admin_or_manager()` OR creator OR (`project_id IS NOT NULL` AND `can_manage_project(project_id)`) |
| notifications | `notifications_own` | ALL | `user_id = current_app_user_id()` (USING + WITH CHECK) |
| messages | `messages_select` | SELECT | `sender_id = current_app_user_id()` OR `recipient_id = current_app_user_id()` |
| messages | `messages_insert` | INSERT | `sender_id = current_app_user_id()` |
| time_logs | `time_logs_select` | SELECT | own OR `is_admin_or_manager()` OR (`project_id IS NOT NULL` AND `can_manage_project(project_id)`) |
| time_logs | `time_logs_write` | ALL | `user_id = current_app_user_id()` (USING + WITH CHECK) |

Dropped legacy policy names: `tasks_write`.

## Trigger

`trg_tasks_recalc_progress` — `AFTER INSERT OR UPDATE OF status, project_id OR DELETE ON planora.tasks FOR EACH ROW EXECUTE FUNCTION planora.recalc_project_progress()`.

`recalc_project_progress()` updates the affected project's `progress` to `COALESCE(ROUND(100.0 * completed / NULLIF(total, 0))::SMALLINT, 0)` and `updated_at = now()`.

## Seed roles

| code | name | can_view_all | description |
|---|---|---|---|
| admin | Admin | TRUE | Full access to all projects, users, and settings |
| manager | Manager | FALSE (set by 004) | Create projects and manage owned or assigned projects and team members |
| member | Member | FALSE | Access only owned or assigned projects and tasks |

## Future group template (`005_future_group_rls_template.sql`, commented out)

Adds `planora.groups`, `planora.group_members`, `planora.project_groups`, SELECT grants to `planora_app_user`, and extends only `planora.has_project_access()` with an OR EXISTS over `project_groups` + `group_members`.
