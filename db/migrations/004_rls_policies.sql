-- ============================================================================
-- Migration 004: Enable Row-Level Security (RLS) & Table Policies
-- Combined Multi-Manager Organization Model:
--   • Admin   : can_view_all = TRUE  → sees & manages ALL projects, tasks, members
--   • Manager : can_view_all = FALSE → creates projects; manages ONLY owned or
--                                      owner/editor projects & their members
--   • Member  : can_view_all = FALSE → sees ONLY assigned projects & tasks
--                                      (can work across multiple managers!)
--
-- Target: Databricks Lakebase (PostgreSQL)
-- Status: 100% idempotent — safe to edit and re-run anytime.
-- Note: Uses ENABLE ROW LEVEL SECURITY (never FORCE, to stay sync-safe).
-- ============================================================================

-- 0. Ensure role flags match the Multi-Manager model
UPDATE planora.roles
SET can_view_all = FALSE,
    description  = 'Create projects and manage owned or assigned projects and team members'
WHERE code = 'manager';

-- 1. Enable RLS on all protected tables
ALTER TABLE planora.projects        ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.tasks           ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.reminders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE planora.time_logs       ENABLE ROW LEVEL SECURITY;

-- 2. Projects policies
DROP POLICY IF EXISTS projects_select ON planora.projects;
CREATE POLICY projects_select ON planora.projects
  FOR SELECT TO planora_app_user
  USING (planora.has_project_access(id));

DROP POLICY IF EXISTS projects_insert ON planora.projects;
CREATE POLICY projects_insert ON planora.projects
  FOR INSERT TO planora_app_user
  WITH CHECK (
    planora.has_role('admin')
    OR (
      planora.has_role('manager')
      AND owner_id = planora.current_app_user_id()
    )
  );

DROP POLICY IF EXISTS projects_update ON planora.projects;
CREATE POLICY projects_update ON planora.projects
  FOR UPDATE TO planora_app_user
  USING (planora.can_manage_project(id))
  WITH CHECK (planora.can_manage_project(id));

DROP POLICY IF EXISTS projects_delete ON planora.projects;
CREATE POLICY projects_delete ON planora.projects
  FOR DELETE TO planora_app_user
  USING (planora.can_manage_project(id));

-- 3. Project Members policies
DROP POLICY IF EXISTS proj_members_select ON planora.project_members;
CREATE POLICY proj_members_select ON planora.project_members
  FOR SELECT TO planora_app_user
  USING (planora.has_project_access(project_id));

DROP POLICY IF EXISTS proj_members_write ON planora.project_members;
CREATE POLICY proj_members_write ON planora.project_members
  FOR ALL TO planora_app_user
  USING (planora.can_manage_project(project_id))
  WITH CHECK (planora.can_manage_project(project_id));

-- 4. Tasks policies
--    • Select        : project access OR task assignee
--    • Insert/Delete : admin, project owner, or project editor only
--    • Update        : admin, project owner/editor, OR assigned member
DROP POLICY IF EXISTS tasks_select ON planora.tasks;
CREATE POLICY tasks_select ON planora.tasks
  FOR SELECT TO planora_app_user
  USING (
    planora.has_project_access(project_id)
    OR assignee_id = planora.current_app_user_id()
  );

DROP POLICY IF EXISTS tasks_write ON planora.tasks;
DROP POLICY IF EXISTS tasks_insert ON planora.tasks;
CREATE POLICY tasks_insert ON planora.tasks
  FOR INSERT TO planora_app_user
  WITH CHECK (planora.can_manage_project(project_id));

DROP POLICY IF EXISTS tasks_update ON planora.tasks;
CREATE POLICY tasks_update ON planora.tasks
  FOR UPDATE TO planora_app_user
  USING (
    planora.can_manage_project(project_id)
    OR assignee_id = planora.current_app_user_id()
  )
  WITH CHECK (
    planora.can_manage_project(project_id)
    OR assignee_id = planora.current_app_user_id()
  );

DROP POLICY IF EXISTS tasks_delete ON planora.tasks;
CREATE POLICY tasks_delete ON planora.tasks
  FOR DELETE TO planora_app_user
  USING (planora.can_manage_project(project_id));

-- 5. Reminders policies
DROP POLICY IF EXISTS reminders_select ON planora.reminders;
CREATE POLICY reminders_select ON planora.reminders
  FOR SELECT TO planora_app_user
  USING (
    project_id IS NULL
    OR planora.has_project_access(project_id)
    OR created_by = planora.current_app_user_id()
  );

DROP POLICY IF EXISTS reminders_write ON planora.reminders;
CREATE POLICY reminders_write ON planora.reminders
  FOR ALL TO planora_app_user
  USING (
    planora.is_admin_or_manager()
    OR created_by = planora.current_app_user_id()
    OR (project_id IS NOT NULL AND planora.can_manage_project(project_id))
  )
  WITH CHECK (
    planora.is_admin_or_manager()
    OR created_by = planora.current_app_user_id()
    OR (project_id IS NOT NULL AND planora.can_manage_project(project_id))
  );

-- 6. Notifications policies (strictly private to each user)
DROP POLICY IF EXISTS notifications_own ON planora.notifications;
CREATE POLICY notifications_own ON planora.notifications
  FOR ALL TO planora_app_user
  USING (user_id = planora.current_app_user_id())
  WITH CHECK (user_id = planora.current_app_user_id());

-- 7. Messages policies (visible only to sender or recipient)
DROP POLICY IF EXISTS messages_select ON planora.messages;
CREATE POLICY messages_select ON planora.messages
  FOR SELECT TO planora_app_user
  USING (
    sender_id = planora.current_app_user_id()
    OR recipient_id = planora.current_app_user_id()
  );

DROP POLICY IF EXISTS messages_insert ON planora.messages;
CREATE POLICY messages_insert ON planora.messages
  FOR INSERT TO planora_app_user
  WITH CHECK (sender_id = planora.current_app_user_id());

-- 8. Time Logs policies (own logs; managers see logs on their projects; admin sees all)
DROP POLICY IF EXISTS time_logs_select ON planora.time_logs;
CREATE POLICY time_logs_select ON planora.time_logs
  FOR SELECT TO planora_app_user
  USING (
    user_id = planora.current_app_user_id()
    OR planora.is_admin_or_manager()
    OR (project_id IS NOT NULL AND planora.can_manage_project(project_id))
  );

DROP POLICY IF EXISTS time_logs_write ON planora.time_logs;
CREATE POLICY time_logs_write ON planora.time_logs
  FOR ALL TO planora_app_user
  USING (user_id = planora.current_app_user_id())
  WITH CHECK (user_id = planora.current_app_user_id());

-- 9. Auto-recalculate projects.progress whenever tasks change
--    Members can update their own assigned task (tasks_update), and this
--    SECURITY DEFINER trigger updates projects.progress safely without
--    giving contributors direct UPDATE access to the projects table.
CREATE OR REPLACE FUNCTION planora.recalc_project_progress()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = planora, pg_temp
AS $$
DECLARE
  v_project_id UUID := COALESCE(NEW.project_id, OLD.project_id);
BEGIN
  UPDATE planora.projects p
  SET progress = COALESCE((
        SELECT ROUND(
          100.0 * COUNT(*) FILTER (WHERE t.status = 'Completed')
          / NULLIF(COUNT(*), 0)
        )::SMALLINT
        FROM planora.tasks t
        WHERE t.project_id = v_project_id
      ), 0),
      updated_at = now()
  WHERE p.id = v_project_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_tasks_recalc_progress ON planora.tasks;
CREATE TRIGGER trg_tasks_recalc_progress
  AFTER INSERT OR UPDATE OF status, project_id OR DELETE
  ON planora.tasks
  FOR EACH ROW
  EXECUTE FUNCTION planora.recalc_project_progress();
