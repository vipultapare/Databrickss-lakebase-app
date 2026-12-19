-- ============================================================================
-- Migration 002: Lakebase OAuth Extension & Shared App Role
-- Target: Databricks Lakebase (PostgreSQL)
-- Note: Replace placeholder emails before running for real workspace users.
-- ============================================================================

-- 1. Enable Databricks OAuth authentication inside Postgres
CREATE EXTENSION IF NOT EXISTS databricks_auth;

-- 2. Shared non-login role that MUST obey RLS (NOBYPASSRLS)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'planora_app_user') THEN
    CREATE ROLE planora_app_user NOLOGIN NOBYPASSRLS;
  END IF;
END $$;

-- 3. Minimal privileges (lookup tables are read-only for app users)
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

-- 4. Example user role registration (uncomment & replace with real workspace emails)
-- SELECT databricks_create_role('member1@company.com', 'USER');
-- SELECT databricks_create_role('member2@company.com', 'USER');
-- GRANT planora_app_user TO "member1@company.com";
-- GRANT planora_app_user TO "member2@company.com";
