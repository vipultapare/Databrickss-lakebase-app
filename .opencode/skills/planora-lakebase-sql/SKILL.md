---
name: Planora Lakebase SQL
description: Use when modifying or debugging the Planora Lakebase (PostgreSQL) database. Covers the planora schema, idempotent SQL migrations, Row-Level Security helper functions and policies, role access model, task progress trigger, and manual RLS verification.
---

# Planora Lakebase SQL

## Schema and files

- Target: Databricks Lakebase (PostgreSQL), schema `planora`.
- Migrations in `db/migrations/` run in order:
  1. `001_schema.sql` — 10 tables + indexes.
  2. `002_oauth_roles.sql` — `databricks_auth` extension, `planora_app_user` role (`NOLOGIN NOBYPASSRLS`), schema/table grants, commented user-role examples.
  3. `003_rls_functions.sql` — centralized `SECURITY DEFINER` helper functions + `GRANT EXECUTE TO planora_app_user`.
  4. `004_rls_policies.sql` — `ENABLE ROW LEVEL SECURITY`, all policies, and `recalc_project_progress()` trigger on `planora.tasks`.
  5. `005_future_group_rls_template.sql` — fully commented template, **do not run as-is**.
- `db/tests/test_rls.sql` — manual repeatable verification script using `SET ROLE`.
- Reference doc: `docs/DATABASE_SCHEMA.md`. Full table/column/policy reference: `references/schema-rls-reference.md`.

## Migration rules

- Every migration must be **idempotent** so it can be safely re-run:
  - `CREATE SCHEMA/TABLE/EXTENSION/INDEX IF NOT EXISTS`
  - `CREATE OR REPLACE FUNCTION`
  - `DROP POLICY IF EXISTS ...; CREATE POLICY ...`
  - `DROP TRIGGER IF EXISTS ...; CREATE TRIGGER ...`
  - Guard `CREATE ROLE` in a `DO $$ ... IF NOT EXISTS ... END $$;` block.
- For new changes, add the next numbered file (e.g. `006_...sql`) rather than editing applied history unless you are intentionally fixing an idempotent definition. Keep header comments describing purpose and target.
- When adding tables for app access:
  - `GRANT` needed privileges to `planora_app_user`.
  - `ENABLE ROW LEVEL SECURITY` (use `ENABLE`, not `FORCE` — repo note: keeps sync-safe).
  - Create policies `TO planora_app_user` for every command; both `USING` (existing rows) and `WITH CHECK` (new/changed rows) must enforce access.
  - Prefer calling centralized helpers (`has_project_access`, `can_manage_project`, `is_admin_or_manager`, `current_app_user_id`, `has_role`) instead of duplicating rules per policy.
  - `GRANT EXECUTE` on any new helper function to `planora_app_user`.
- Keep `synchronize: false` on TypeORM — never expect entities to migrate the DB.

## Identity and helper functions (`003_rls_functions.sql`)

- `planora.effective_user_email()`:
  - resolves `NULLIF(current_setting('role', true), 'none')` first, else `session_user`, lowercased.
  - Why: inside `SECURITY DEFINER` functions `current_user` becomes the function owner; `session_user` stays the OAuth user; checking the `role` setting preserves `SET ROLE` test behavior.
- `planora.current_app_user_id()` — active `planora.users.id` matching `effective_user_email()`.
- `planora.has_role(text)` — active user has given `planora.roles.code`.
- `planora.is_admin_or_manager()` — active user's role has `can_view_all = TRUE` (only `admin` after migration 004).
- `planora.has_project_access(uuid)` — single source of truth for read access:
  - admin/manager with `can_view_all = TRUE` (admin), OR
  - project owner (`projects.owner_id = current_app_user_id()`), OR
  - member in `planora.project_members`.
- `planora.can_manage_project(uuid)` — admin/manager (`can_view_all`), OR project owner, OR `project_members.project_role IN ('owner', 'editor')`.

## Role and policy model

- `roles` seeded: `admin` (`can_view_all = TRUE`), `manager` (`FALSE`), `member` (`FALSE`). Migration 004 normalizes `manager` to `can_view_all = FALSE`.
- Access matrix:
  - **Admin:** sees/manages all projects, tasks, members, reminders, time logs.
  - **Manager:** creates projects; sees/manages only owned or joined projects (`owner`/`editor` can manage).
  - **Member:** sees assigned projects/tasks (can span multiple managers); can update own assigned tasks; cannot create projects or directly update `projects`.
- Table policies (`004_rls_policies.sql`):
  - `projects`: select via `has_project_access`; insert only `has_role('admin')` or `has_role('manager') AND owner_id = current_app_user_id()`; update/delete via `can_manage_project`.
  - `project_members`: select via `has_project_access`; writes via `can_manage_project`.
  - `tasks`: select via project access OR `assignee_id = current_app_user_id()`; insert/delete via `can_manage_project`; update via `can_manage_project` OR own assignment.
  - `reminders`: select if global (`project_id IS NULL`), project access, or creator; writes for admin/manager (`is_admin_or_manager`), creator, or project manager.
  - `notifications`: strictly private `user_id = current_app_user_id()` for ALL commands.
  - `messages`: select sender/recipient; insert only `sender_id = current_app_user_id()`.
  - `time_logs`: select own, admin/manager (with `can_view_all`), or project manager; write only own (`user_id = current_app_user_id()`).
- RLS is **not** enabled on `planora.roles`, `planora.job_titles`, or `planora.users`; those rely on grants/read access in `002_oauth_roles.sql`.
- Progress trigger:
  - `planora.recalc_project_progress()` (SECURITY DEFINER) recalculates `projects.progress` as percent of tasks with `status = 'Completed'` (`ROUND`, `0` when no tasks) and updates `updated_at`.
  - Fires `AFTER INSERT OR UPDATE OF status, project_id OR DELETE ON planora.tasks` per row.
  - Members update their own tasks and progress recalculates without granting direct `projects` UPDATE.

## Access changes and future group RLS

- Keep per-user OBO (`current_user` = user email) for private notifications, messages, and audit.
- To add group/team-based access, activate the commented template in `005_future_group_rls_template.sql` as a new numbered migration: creates `groups`, `group_members`, `project_groups`, grants SELECT, and updates **only** `planora.has_project_access()` with an extra `EXISTS` over group membership. Do not rewrite table policies.
- Onboarding a new user requires no policy changes: ensure workspace user exists, then `SELECT databricks_create_role('<email>', 'USER'); GRANT planora_app_user TO "<email>";`, then insert their `planora.users` row (default role `member`).
- Adding a manager with single-project access: create OAuth role, insert `users` with manager role, insert `project_members` row for only the target project (see README example).

## Verification and pitfalls

- Manual SQL checks in `db/tests/test_rls.sql`: confirm `rowsecurity`, list policies from `pg_policies`, then `SET ROLE "member@company.com"` / `SET ROLE "admin@company.com"` and compare visible projects/tasks. Always `RESET ROLE;` afterwards.
- Never run app queries as the project/table owner role (`BYPASSRLS`) or any role with `BYPASSRLS`.
- `databricks_create_role` fails with `[Databricks Auth] Identity not found. (SQLSTATE 22023)` if the user was not added to the Databricks workspace first.
- `42501` surfaced by the backend usually means an RLS/role denial — do not "fix" it by granting elevated roles; verify policy and user row/role.
- `planora.roles` and `job_titles` are read-only for app users; don't attempt writes through the backend.
- Check constraints enforce: statuses `Completed | In Progress | Pending | At Risk`, priorities `Low | Medium | High | Urgent`, project roles `owner | editor | contributor | viewer`, reminder types `meeting | deadline | review`, notification types `project | task | meeting`.
