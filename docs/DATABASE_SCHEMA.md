# Planora — Lakebase (PostgreSQL) Database Schema

This document describes the relational schema created in **Databricks Lakebase (PostgreSQL)** under the `planora` schema for the **Planora Project Management & Team Performance Portal**.

---

## Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigned to"
    JOB_TITLES ||--o{ USERS : "describes"
    USERS ||--o{ PROJECTS : "owns"
    USERS ||--o{ PROJECT_MEMBERS : "participates in"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has members"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "assigned to"
    PROJECTS ||--o{ REMINDERS : "tracks"
    USERS ||--o{ REMINDERS : "created by"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ MESSAGES : "sends"
    USERS ||--o{ MESSAGES : "receives"
    PROJECTS ||--o{ MESSAGES : "discusses"
    USERS ||--o{ TIME_LOGS : "logs"
    PROJECTS ||--o{ TIME_LOGS : "tracked on"
    TASKS ||--o{ TIME_LOGS : "tracked on"

    ROLES {
        uuid id PK
        text code UK "admin | manager | member"
        text name
        text description
        boolean can_view_all
        timestamptz created_at
    }

    JOB_TITLES {
        uuid id PK
        text name UK
    }

    USERS {
        uuid id PK
        text email UK "Matches Databricks SSO email"
        text full_name
        uuid role_id FK
        uuid job_title_id FK "Nullable"
        text avatar_url "Nullable"
        boolean is_active
        timestamptz created_at
    }

    PROJECTS {
        uuid id PK
        text code UK "e.g. PL-01"
        text name
        uuid owner_id FK
        text category
        text status "Completed | In Progress | Pending | At Risk"
        text priority "Low | Medium | High | Urgent"
        smallint progress "0-100"
        date due_date
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    PROJECT_MEMBERS {
        uuid project_id PK,FK
        uuid user_id PK,FK
        text project_role "owner | editor | contributor | viewer"
        timestamptz added_at
    }

    TASKS {
        uuid id PK
        text task_code UK "e.g. TSK-104"
        text title
        uuid project_id FK
        uuid assignee_id FK "Nullable"
        text status "Completed | In Progress | Pending | At Risk"
        text priority "Low | Medium | High | Urgent"
        date due_date
        numeric estimated_hours
        text description
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    REMINDERS {
        uuid id PK
        uuid project_id FK "Nullable"
        text title
        text subtitle
        text reminder_type "meeting | deadline | review"
        timestamptz starts_at
        timestamptz ends_at
        text notes
        uuid created_by FK
        timestamptz created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        text title
        text subtitle
        text notif_type "project | task | meeting"
        boolean is_read
        timestamptz created_at
    }

    MESSAGES {
        uuid id PK
        uuid sender_id FK
        uuid recipient_id FK
        uuid project_id FK "Nullable"
        text body
        boolean is_read
        timestamptz created_at
    }

    TIME_LOGS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK "Nullable"
        uuid task_id FK "Nullable"
        timestamptz started_at
        timestamptz ended_at
        integer duration_secs
        boolean is_running
    }
```

---

## Tables Overview

| # | Table | Purpose | RLS Scope |
|---|---|---|---|
| 1 | `planora.roles` | Normalized RBAC access roles (`admin`, `manager`, `member`) with `can_view_all` flag (`true` for `admin` only) | Read-only for app users |
| 2 | `planora.job_titles` | Lookup table for standardized employee job titles | Read-only for app users |
| 3 | `planora.users` | Application user profiles mapped 1:1 to Databricks SSO emails | Active workspace users |
| 4 | `planora.projects` | Project portfolio records (status, priority, owner, progress, due date) | **Admin:** all; **Manager:** owned/joined (can create new); **Member:** assigned only |
| 5 | `planora.project_members` | Junction table granting project membership (`owner`, `editor`, `contributor`, `viewer`) — supports members working across **multiple managers** | Read for accessible projects; write for admin / project owner / editor |
| 6 | `planora.tasks` | Deliverable tasks linked to a project and assignee | Read for project access or assignee; insert/delete for managers/owners/admins; update also allowed for assigned member |
| 7 | `planora.reminders` | Upcoming meetings, deadlines, and review checkpoints | Read for accessible projects, global, or creator; write for creator / project manager / admin |
| 8 | `planora.notifications` | Per-user alert feed (project, task, and meeting updates) | Private to `user_id` |
| 9 | `planora.messages` | Direct/project messages between team members | Private to sender and recipient (`INSERT` enforced as `sender_id = current_user`) |
| 10 | `planora.time_logs` | Focus/time-tracker entries powering the Time Tracker widget | Write own logs; read own logs, project logs (manager), or all (admin) |

---

## Key Design Decisions

1. **Normalized `roles` and `job_titles`:**  
   Access roles (`role_id`) are separated from display titles (`job_title_id`) so RBAC/RLS rules can evolve cleanly (e.g., adding new roles or future `permissions` + `role_permissions` tables) without altering `planora.users`.
2. **No UI styling columns in the database:**  
   Properties like `initials`, `avatar_bg`, and `avatar_text` are intentionally excluded from `planora.users`. The database stores only an optional `avatar_url`; initials and deterministic avatar colors are computed in the React UI.
3. **Multi-manager access via `project_members`:**  
   `project_members` uses `(project_id, user_id)` as a composite primary key. Managers only see and manage projects they own (or hold `owner`/`editor` membership on), while a single member can be assigned to projects owned by **multiple different managers**.
4. **Automatic `projects.progress` calculation:**  
   A `SECURITY DEFINER` trigger (`trg_tasks_recalc_progress` → `planora.recalc_project_progress()`) automatically recalculates `projects.progress` whenever any task is inserted, updated, or deleted — so members can update their own assigned tasks without needing direct `UPDATE` rights on `planora.projects`.
5. **Analytics derived dynamically:**  
   Weekly/monthly activity charts (`Project Analytics`) and completion gauges (`Project Progress`) are computed directly from `tasks` (`created_at`, `completed_at`, `status`) and `time_logs` rather than duplicating static summary rows.

---

## Full Schema DDL

```sql
CREATE SCHEMA IF NOT EXISTS planora;

-- 1. Access Roles
CREATE TABLE IF NOT EXISTS planora.roles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  can_view_all    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Job Titles
CREATE TABLE IF NOT EXISTS planora.job_titles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT UNIQUE NOT NULL
);

-- 3. Users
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

-- 5. Project Members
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

-- 8. Notifications
CREATE TABLE IF NOT EXISTS planora.notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES planora.users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  subtitle        TEXT NOT NULL DEFAULT '',
  notif_type      TEXT NOT NULL CHECK (notif_type IN ('project', 'task', 'meeting')),
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Messages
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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tasks_project_id   ON planora.tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id  ON planora.tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status       ON planora.tasks(status);
CREATE INDEX IF NOT EXISTS idx_proj_members_user  ON planora.project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON planora.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_time_logs_user     ON planora.time_logs(user_id, is_running);
```

### Seed Lookup Data

```sql
INSERT INTO planora.roles (code, name, description, can_view_all) VALUES
  ('admin',   'Admin',   'Full access to all projects, users, and settings', TRUE),
  ('manager', 'Manager', 'Create projects and manage owned or assigned projects and team members', FALSE),
  ('member',  'Member',  'Access only owned or assigned projects and tasks', FALSE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO planora.job_titles (name) VALUES
  ('Program Delivery Manager'),
  ('Tech Lead'),
  ('Frontend Architect'),
  ('UI Engineer'),
  ('Product Engineer')
ON CONFLICT (name) DO NOTHING;
```
