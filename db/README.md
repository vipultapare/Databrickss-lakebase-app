# Database Migrations & RLS Management (`db/`)

Instead of running ad-hoc SQL snippets that are hard to track later, all **Lakebase (PostgreSQL)** schema, OAuth role, and **Row-Level Security (RLS)** definitions are version-controlled here as **idempotent SQL migrations**.

You can run these files in order via:
- The **Lakebase SQL Editor**,
- A **Databricks Git Folder / Notebook** calling the Lakebase endpoint, or
- A future automated migration runner in CI/CD / NestJS.

---

## Folder Layout

```text
db/
├── migrations/
│   ├── 001_schema.sql                    # Core 10 tables + indexes (done)
│   ├── 002_oauth_roles.sql               # databricks_auth + planora_app_user (done)
│   ├── 003_rls_functions.sql             # 5 centralized SECURITY DEFINER helpers (done)
│   ├── 004_rls_policies.sql              # Multi-manager RLS policies + progress trigger (done)
│   └── 005_future_group_rls_template.sql # Commented template for future group-based RLS
├── tests/
│   └── test_rls.sql                      # Repeatable SET ROLE verification script
└── README.md
```

---

## How Future RLS Changes Stay Easy

1. **All table policies call one helper:** `planora.has_project_access(project_id)`.
2. **To add group/team-based RLS later** (e.g., *Engineering* sees Engineering projects, *Finance* sees Finance projects):
   - Keep **Per-User OBO** (`current_user` = email) so private notifications, messages, and audit trails keep working.
   - Activate the template in [005_future_group_rls_template.sql](./migrations/005_future_group_rls_template.sql) as a new numbered migration (`005_group_rls.sql`).
   - It creates `groups`, `group_members`, and `project_groups`, then updates **only** `planora.has_project_access()` — zero rewrites across `projects`, `tasks`, `project_members`, or `reminders`.
3. **Every migration is idempotent** (`IF NOT EXISTS`, `CREATE OR REPLACE`, `DROP POLICY IF EXISTS`) so you can safely update and re-run it after editing.
4. **Always re-run `tests/test_rls.sql`** after any RLS change to verify access for both `member` and `admin`.
