-- ============================================================================
-- Migration 001: Core Planora Schema (10 normalized tables + indexes)
-- Target: Databricks Lakebase (PostgreSQL)
-- Status: Safe to re-run (idempotent)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS planora;

-- 1. Access Roles (RBAC & RLS)
CREATE TABLE IF NOT EXISTS planora.roles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  can_view_all    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Job Titles (display lookup)
CREATE TABLE IF NOT EXISTS planora.job_titles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT UNIQUE NOT NULL
);

-- 3. Users (mapped 1:1 to Databricks SSO email)
CREATE TABLE IF NOT EXISTS planora.users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT UNIQUE NOT NULL,
  full_name       TEXT NOT NULL,
  role_id         UUID NOT NULL REFERENCES planora.roles(id),
  job_title_id    UUID REFERENCES planora.job_titles(id),
  avatar_url      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Projects
CREATE TABLE IF NOT EXISTS planora.projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  owner_id        UUID NOT NULL REFERENCES planora.users(id),
  category        TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'In Progress'
                  CHECK (status IN ('Completed', 'In Progress', 'Pending', 'At Risk')),
  priority        TEXT NOT NULL DEFAULT 'Medium'
                  CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  progress        SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  due_date        DATE,
  description     TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Project Members (per-user project access for RLS)
CREATE TABLE IF NOT EXISTS planora.project_members (
  project_id      UUID NOT NULL REFERENCES planora.projects(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES planora.users(id) ON DELETE CASCADE,
  project_role    TEXT NOT NULL DEFAULT 'contributor'
                  CHECK (project_role IN ('owner', 'editor', 'contributor', 'viewer')),
  added_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);

-- 6. Tasks
CREATE TABLE IF NOT EXISTS planora.tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_code       TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  project_id      UUID NOT NULL REFERENCES planora.projects(id) ON DELETE CASCADE,
  assignee_id     UUID REFERENCES planora.users(id),
  status          TEXT NOT NULL DEFAULT 'In Progress'
                  CHECK (status IN ('Completed', 'In Progress', 'Pending', 'At Risk')),
  priority        TEXT NOT NULL DEFAULT 'Medium'
                  CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  due_date        DATE,
  estimated_hours NUMERIC(6,2) NOT NULL DEFAULT 0,
  description     TEXT NOT NULL DEFAULT '',
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Reminders
CREATE TABLE IF NOT EXISTS planora.reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID REFERENCES planora.projects(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL DEFAULT '',
  reminder_type   TEXT NOT NULL CHECK (reminder_type IN ('meeting', 'deadline', 'review')),
  starts_at       TIMESTAMPTZ NOT NULL,
  ends_at         TIMESTAMPTZ,
  notes           TEXT NOT NULL DEFAULT '',
  created_by      UUID REFERENCES planora.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Notifications (private per user)
CREATE TABLE IF NOT EXISTS planora.notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES planora.users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL DEFAULT '',
  notif_type      TEXT NOT NULL CHECK (notif_type IN ('project', 'task', 'meeting')),
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Messages (private between sender & recipient)
CREATE TABLE IF NOT EXISTS planora.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id       UUID NOT NULL REFERENCES planora.users(id),
  recipient_id    UUID NOT NULL REFERENCES planora.users(id),
  project_id      UUID REFERENCES planora.projects(id) ON DELETE SET NULL,
  body            TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Time Logs
CREATE TABLE IF NOT EXISTS planora.time_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES planora.users(id) ON DELETE CASCADE,
  project_id      UUID REFERENCES planora.projects(id) ON DELETE SET NULL,
  task_id         UUID REFERENCES planora.tasks(id) ON DELETE SET NULL,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at        TIMESTAMPTZ,
  duration_secs   INTEGER NOT NULL DEFAULT 0,
  is_running      BOOLEAN NOT NULL DEFAULT FALSE
);

-- Performance & RLS join indexes
CREATE INDEX IF NOT EXISTS idx_tasks_project_id   ON planora.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id  ON planora.tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status       ON planora.tasks(status);
CREATE INDEX IF NOT EXISTS idx_proj_members_user  ON planora.project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON planora.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_time_logs_user     ON planora.time_logs(user_id, is_running);
