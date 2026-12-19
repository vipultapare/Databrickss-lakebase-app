-- ============================================================================
-- Migration 003: Centralized RLS Helper Functions
-- Why centralized?
--   All table policies call these functions. If access rules change later
--   (e.g., adding group/department-based access), update has_project_access()
--   ONCE instead of rewriting every table policy.
-- ============================================================================

-- 1. Resolve current authenticated Databricks user UUID
CREATE OR REPLACE FUNCTION planora.current_app_user_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
  SELECT id
  FROM planora.users
  WHERE lower(email) = lower(current_user)
    AND is_active = TRUE
  LIMIT 1;
$$;

-- 2. Check whether current user holds a specific workspace role code
CREATE OR REPLACE FUNCTION planora.has_role(p_role_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM planora.users u
    JOIN planora.roles r ON r.id = u.role_id
    WHERE lower(u.email) = lower(current_user)
      AND u.is_active = TRUE
      AND r.code = p_role_code
  );
$$;

-- 3. Check whether current user holds a role with full org visibility (admin)
CREATE OR REPLACE FUNCTION planora.is_admin_or_manager()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM planora.users u
    JOIN planora.roles r ON r.id = u.role_id
    WHERE lower(u.email) = lower(current_user)
      AND u.is_active = TRUE
      AND r.can_view_all = TRUE
  );
$$;

-- 4. Single source of truth for project read access
--    • Admin   : all projects (can_view_all = TRUE)
--    • Manager : only owned or joined projects
--    • Member  : only owned or joined projects (works across multiple managers!)
-- Future group-based RLS simply adds an OR EXISTS(...) check here against
-- planora.project_groups + planora.group_members.
CREATE OR REPLACE FUNCTION planora.has_project_access(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
  SELECT planora.is_admin_or_manager()
    OR EXISTS (
      SELECT 1
      FROM planora.projects p
      WHERE p.id = p_project_id
        AND p.owner_id = planora.current_app_user_id()
    )
    OR EXISTS (
      SELECT 1
      FROM planora.project_members pm
      WHERE pm.project_id = p_project_id
        AND pm.user_id = planora.current_app_user_id()
    );
$$;

-- 5. Single source of truth for project management rights (edit/delete/add members)
--    Allowed for: admin, project owner, or project_members with owner/editor role.
CREATE OR REPLACE FUNCTION planora.can_manage_project(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
  SELECT planora.is_admin_or_manager()
    OR EXISTS (
      SELECT 1
      FROM planora.projects p
      WHERE p.id = p_project_id
        AND p.owner_id = planora.current_app_user_id()
    )
    OR EXISTS (
      SELECT 1
      FROM planora.project_members pm
      WHERE pm.project_id = p_project_id
        AND pm.user_id = planora.current_app_user_id()
        AND pm.project_role IN ('owner', 'editor')
    );
$$;

GRANT EXECUTE ON FUNCTION planora.current_app_user_id() TO planora_app_user;
GRANT EXECUTE ON FUNCTION planora.has_role(TEXT) TO planora_app_user;
GRANT EXECUTE ON FUNCTION planora.is_admin_or_manager() TO planora_app_user;
GRANT EXECUTE ON FUNCTION planora.has_project_access(UUID) TO planora_app_user;
GRANT EXECUTE ON FUNCTION planora.can_manage_project(UUID) TO planora_app_user;
