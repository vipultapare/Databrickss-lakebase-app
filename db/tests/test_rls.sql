-- ============================================================================
-- Repeatable RLS Verification Script
-- Replace placeholder emails with your real mapped Databricks emails.
-- ============================================================================

-- 1. Confirm RLS is enabled on all protected tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'planora'
ORDER BY tablename;

-- 2. List all active policies
SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'planora'
ORDER BY tablename, policyname;

-- 3. Test as a restricted MEMBER user
--    Expected: sees ONLY assigned/owned projects, tasks, and private alerts.
SET ROLE "member1@company.com";
SELECT current_user;
SELECT code, name FROM planora.projects ORDER BY code;
SELECT task_code, title FROM planora.tasks ORDER BY task_code;
SELECT title FROM planora.notifications;
RESET ROLE;

-- 4. Test as an ADMIN / MANAGER user
--    Expected: sees ALL projects & tasks.
SET ROLE "admin@company.com";
SELECT current_user;
SELECT code, name FROM planora.projects ORDER BY code;
SELECT task_code, title FROM planora.tasks ORDER BY task_code;
RESET ROLE;
