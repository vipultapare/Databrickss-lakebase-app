-- ============================================================================
-- TEMPLATE (DO NOT RUN YET): Future Group-Based RLS Extension
--
-- How this works:
--   Instead of switching away from Per-User OBO (which would break private
--   notifications, messages, and audit trails), you keep Per-User OBO and
--   model groups/teams as data inside Lakebase.
--
-- Benefit:
--   Because every table policy calls planora.has_project_access(project_id),
--   you ONLY update that ONE function — ZERO policy rewrites across tables!
-- ============================================================================

/*
CREATE TABLE IF NOT EXISTS planora.groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT UNIQUE NOT NULL,          -- e.g. 'engineering', 'finance'
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS planora.group_members (
  group_id    UUID NOT NULL REFERENCES planora.groups(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES planora.users(id) ON DELETE CASCADE,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS planora.project_groups (
  project_id  UUID NOT NULL REFERENCES planora.projects(id) ON DELETE CASCADE,
  group_id    UUID NOT NULL REFERENCES planora.groups(id) ON DELETE CASCADE,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, group_id)
);

GRANT SELECT ON planora.groups, planora.group_members, planora.project_groups
  TO planora_app_user;

-- Update ONLY has_project_access() — every existing policy inherits group access!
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
    )
    OR EXISTS (
      SELECT 1
      FROM planora.project_groups pg
      JOIN planora.group_members gm ON gm.group_id = pg.group_id
      WHERE pg.project_id = p_project_id
        AND gm.user_id = planora.current_app_user_id()
    );
$$;
*/
