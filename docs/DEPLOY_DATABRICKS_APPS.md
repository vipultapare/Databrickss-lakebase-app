# Deploy Planora to Databricks Apps (from GitHub)

Planora deploys as **one Databricks App**:

- **NestJS backend** (`backend/`) serves the REST API under `/api/*` and also serves the built **React/Vite frontend** (`dist/`) from the same process.
- One process binds `DATABRICKS_APP_PORT` on `0.0.0.0` (no CORS, no second service).
- Auth uses `AUTH_MODE=databricks-apps` (forwarded user headers `X-Forwarded-Access-Token` / `X-Forwarded-Email`), exchanges each user's OBO token for a Lakebase credential, and connects as that user's email so PostgreSQL RLS applies.

## Which path are you on?

| | Databricks **Free Edition** | Paid workspace |
| --- | --- | --- |
| GitHub Actions auth | Personal access token (`DATABRICKS_TOKEN` secret) | OIDC federation (no stored secret) |
| Can create service principal? | No (account-level, blocked) | Yes |
| Source deployment | Git-backed app (code stays in GitHub) | Bundle upload or Git-backed |
| Pipeline trigger | `databricks apps deploy <app>` | `databricks bundle deploy` + `bundle run` |
| Files used | `app.yaml` (critical), `deploy.yml` | All: `app.yaml`, `databricks.yml`, `deploy.yml` |

**Free Edition restriction (official):** "No access to the account console or account-level APIs." That blocks service principals and OIDC federation policies. Personal access tokens and Databricks Apps remain available.

---

## Files involved

| File | Purpose |
| --- | --- |
| `app.yaml` | Runtime command (`node backend/dist/main.js`), env vars, `LAKEBASE_ENDPOINT` via `valueFrom: postgres`, health check `/api/health`. **Read by Databricks Apps from the repo root on every deploy.** |
| `.github/workflows/deploy.yml` | GitHub Actions pipeline: calls `databricks apps deploy planora` and waits for `RUNNING` (Free Edition PAT version). |
| `databricks.yml` | Declarative Automation Bundle — used on paid workspaces / CLI only. The Free Edition pipeline does not use it. |
| `package.json` | Root `build` builds backend + frontend (run by Databricks Apps automatically); `start` runs the built server |
| `backend/src/main.ts` | Global `/api` prefix, static frontend serving + SPA fallback, `DATABRICKS_APP_PORT` / `0.0.0.0` |
| `backend/src/lakebase/lakebase.service.ts` | Accepts `PG_HOST`/`PGHOST`, `PG_PORT`/`PGPORT`, `PG_DATABASE`/`PGDATABASE` (resource-injected names work too) |

---

# Path A — Databricks Free Edition (recommended for you)

No service principals, no OIDC, no code uploaded to the workspace. Databricks pulls the repo from GitHub at deploy time.

## Prerequisites

1. **Databricks Free Edition workspace** with **Apps** available and **user authorization** enabled.
2. **Lakebase** (Free Edition allows one project per account), with migrations `db/migrations/001`–`004` applied to the `planora` schema.
3. **Per-user Lakebase OAuth roles** set up (see [LAKEBASE_OAUTH_SETUP.md](./LAKEBASE_OAUTH_SETUP.md)) for every person who will open the app, including you:
   ```sql
   SELECT databricks_create_role('<your-email>', 'USER');
   GRANT planora_app_user TO "<your-email>";
   ```
4. **GitHub repository** containing this project, **public** (public repos need no Git credential; private repos would require a Git credential on the app's service principal, which is awkward on Free Edition).
5. Databricks CLI v1.x locally (optional — only to find Lakebase IDs / test commands).

### Step 1 — Push the project to GitHub

Make sure `app.yaml`, `package.json`, `backend/`, `src/`, `dist` is **not** committed (`.gitignore` covers `node_modules`, `dist`, `.env`). Push to `main`.

### Step 2 — Create a personal access token (PAT)

1. In the Databricks workspace: **username (top right) → Settings → Developer → Access tokens → Manage → Generate new token**.
2. Name it e.g. `planora-github-actions`, set a lifetime (e.g. 90 days).
3. Scope: choose the broadest option shown (e.g. **All APIs**). If you must pick scopes manually, make sure the **Apps** APIs and **Lakebase/Postgres** APIs are included.
4. Copy the token — it is shown only once.

### Step 3 — Create the app with a Git source

1. In the Databricks workspace left nav: **Apps → Create app → Create a custom app**.
2. App name: `planora` (lowercase letters/numbers/hyphens, ≤ 26 chars, unique in workspace).
3. On **Configure Git repository**:
   - Repository URL: `https://github.com/<you>/<repo>`
   - Git provider: **GitHub**
   - Branch: `main`
   - Leave **Enable auto deploy on push events** off (it requires a private repo + Databricks GitHub App + Git credential).
4. Click **Create app**.

> No source files are uploaded. Databricks reads the repo directly on each deploy.

### Step 4 — Attach Lakebase and allow the user token

1. Open the app → **Settings → Resources → Add resource → Database**.
   - Choose your Lakebase project → branch → database (e.g. `databricks_postgres`).
   - Resource key: **`postgres`** (must match `valueFrom: postgres` in `app.yaml`).
   - Permission: **Can connect and create** (`CAN_CONNECT_AND_CREATE`).
2. **Settings → User authorization → Add scope**: `postgres`, then Save.
   - If this section is missing in Free Edition, the per-user OBO credential exchange in `auth.service.ts` cannot work — see Troubleshooting.

### Step 5 — Add GitHub repository variable and secret

In the GitHub repo: **Settings → Secrets and variables → Actions**.

- **Variables** tab → New repository variable:
  - Name: `DATABRICKS_HOST`
  - Value: `https://<your-workspace>.cloud.databricks.com` (no trailing slash)
- **Secrets** tab → New repository secret:
  - Name: `DATABRICKS_TOKEN`
  - Value: the PAT from Step 2

Optionally add required reviewers under **Environments** if you later add an `environment:` line to the workflow.

### Step 6 — Run the pipeline

Push a commit to `main`, or go to **Actions → Deploy Planora to Databricks Apps → Run workflow**.

What the workflow does (`.github/workflows/deploy.yml`):

1. Checks out the repo and installs the Databricks CLI.
2. Verifies the PAT works and the app exists (`databricks apps get planora`).
3. Runs `databricks apps deploy planora --auto-approve --timeout 10m --json '{"git_source":{"branch":"main"}}'`.
   - This creates a **deployment** of the Git-backed app. Databricks clones the configured branch, runs `npm install` + `npm run build` (from root `package.json`), reads `app.yaml`, starts `node backend/dist/main.js`, and checks `GET /api/health`.
   - `git_source` must be passed explicitly: the API only reuses the previous deployment's source when an active deployment already exists. On the very first deployment you get `Source code path or git source is required for an app with no previous active deployment` if it's omitted. The repository URL/provider live on the app; only the branch is in the request.
4. Polls `databricks apps get planora` until the state is `RUNNING`.

### Step 7 — Verify

1. Open the app URL from the Databricks Apps page (after first launch, approve the `postgres` scope consent if prompted).
2. `https://<app-url>/api/health` should return `{"status":"ok",...}`.
3. Sign in as yourself and open the app; the dashboard loads with your RLS-filtered projects.
4. Check logs from the app page or `databricks apps logs planora`.

### Redeploying after code changes

Push to `main` → the workflow runs again → Databricks redeploys the latest commit of the branch. You can also use **Deploy → From Git → main** in the app UI without GitHub Actions.

### Manual fallback (no pipeline)

In the app page: **Deploy → From Git → branch `main` → source path empty → Deploy**. This does the same thing as the workflow.

---

# Path B — Paid workspace (OIDC + bundle)

Use this only if you later move to a workspace where you can create a service principal. The current `.github/workflows/deploy.yml` is the Free Edition PAT version; on a paid workspace replace it with the OIDC version below and keep `databricks.yml` in sync.

## One-time setup

1. Create a **service principal** with workspace access, permission to manage apps, and `CAN MANAGE` on the Lakebase project.
2. Create an OIDC **federation policy** for it:

   ```bash
   databricks account service-principal-federation-policy create <SP_NUMERIC_ID> --json '{
     "oidc_policy": {
       "issuer": "https://token.actions.githubusercontent.com",
       "audiences": ["<DATABRICKS_ACCOUNT_ID>"],
       "subject": "repo:<org>/<repo>:environment:prod"
     }
   }'
   ```

3. In GitHub: **Settings → Environments → New environment** `prod`, add **variables**:
   - `DATABRICKS_HOST` = `https://<your-workspace>.cloud.databricks.com`
   - `DATABRICKS_CLIENT_ID` = the service principal **application ID** (UUID)
4. Fill `databricks.yml` variables `lakebase_branch` and `lakebase_database`.

## OIDC workflow (replace `.github/workflows/deploy.yml` with this on a paid workspace)

```yaml
name: Deploy Planora to Databricks Apps

on:
  workflow_dispatch:
  push:
    branches: [main]

permissions:
  id-token: write
  contents: read

concurrency:
  group: planora-deploy-${{ github.ref }}
  cancel-in-progress: false

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: prod
    env:
      DATABRICKS_AUTH_TYPE: github-oidc
      DATABRICKS_HOST: ${{ vars.DATABRICKS_HOST }}
      DATABRICKS_CLIENT_ID: ${{ vars.DATABRICKS_CLIENT_ID }}
    steps:
      - uses: actions/checkout@v4
      - uses: databricks/setup-cli@main
      - run: databricks bundle validate --target prod
      - run: databricks bundle deploy --target prod
      - run: databricks bundle run planora --target prod
      - name: Wait for app to be running
        env:
          APP_NAME: planora
        run: |
          for i in $(seq 1 20); do
            STATE=$(databricks apps get "$APP_NAME" --output json | jq -r '.app_status.state // .status.state // empty')
            echo "Attempt $i/20: state=$STATE"
            if [ "$STATE" = "RUNNING" ]; then
              exit 0
            fi
            sleep 15
          done
          echo "App did not reach RUNNING state within 5 minutes" >&2
          exit 1
```

> Important: `bundle deploy` syncs the repo into the bundle's workspace folder (`/Workspace/Users/.../.bundle/planora/prod`). If you want to avoid that on a paid workspace, use the Git-backed app + `databricks apps deploy` pattern from Path A instead.

---

## Environment variables: local vs Databricks Apps

| Purpose | Local `backend/.env` | Databricks Apps |
| --- | --- | --- |
| Auth mode | `AUTH_MODE=local-cli` | `AUTH_MODE=databricks-apps` (in `app.yaml` / `databricks.yml`) |
| Workspace URL | `DATABRICKS_HOST=...` | Auto-injected `DATABRICKS_HOST` |
| Lakebase endpoint | `LAKEBASE_ENDPOINT=projects/.../endpoints/...` | `LAKEBASE_ENDPOINT` via `valueFrom: postgres` (resolves endpoint path) |
| Postgres host / port / db | `PG_HOST`, `PG_PORT`, `PG_DATABASE` | Auto-injected `PGHOST`, `PGPORT`, `PGDATABASE`; backend accepts both names |
| Schema | `PG_SCHEMA=planora` | `PG_SCHEMA=planora` (in `app.yaml` / `databricks.yml`) |
| Port / host | `PORT=3000` | `DATABRICKS_APP_PORT` auto-injected, binds `0.0.0.0` |

Do **not** commit `.env` files or tokens. The app ignores the auto-injected `PGUSER`/`PGPASSWORD` and always uses the signed-in user's email + per-user OBO credential.

---

## Verification checklist

```powershell
# Local production build (same build the platform runs)
npm run build

# Local production-mode smoke test (uses backend/.env if present)
npm start
# then open http://localhost:3000 (UI) and http://localhost:3000/api/health
```

After deployment:

1. `databricks apps get planora` shows `RUNNING`.
2. Open the app URL → sign in; the UI loads (dev-auth "Switch User" modal is hidden in `databricks-apps` mode).
3. `GET /api/health` returns `{"status":"ok",...}`.
4. `GET /api/health/db` (authenticated) returns `authMode: "databricks-apps"`, `pgCurrentUser` = your email, and RLS-filtered projects.
5. First launch prompts for consent to the `postgres` scope.

---

## Troubleshooting

| Symptom | Cause / Fix |
| --- | --- |
| `databricks apps get planora` says app not found | App name mismatch or app not created yet — create it via UI (Path A Step 3) |
| `Invalid access token` / 401 in workflow | `DATABRICKS_TOKEN` secret missing, expired, or PAT lacks scopes; regenerate PAT with Apps + Postgres access |
| `DATABRICKS_HOST` error | Set repository variable to full URL `https://<workspace>.cloud.databricks.com` (no trailing slash) |
| Build fails (`Failed to build app`) / `Could not find a declaration file for module 'express'` / `tsc: not found` | Databricks builds with `NODE_ENV=production`, so plain `npm install` skips `devDependencies` (TypeScript, Vite, Nest CLI, `@types/*`). Root `build` now runs `npm install --include=dev` for root and backend — keep those flags |
| App starts but crashes immediately | Check Logs; usually a missing env var (`LAKEBASE_ENDPOINT`, `PGHOST`) or Lakebase credential/permission error |
| Workflow deploys but serves old code | Databricks deploys the latest commit on the configured branch; confirm the app's Git reference is `main` and the app page's Deployments list shows your commit |
| `Source code path or git source is required for an app with no previous active deployment` | First deployment with no active deployment to reuse; the deploy request omitted `git_source`. Fixed in the workflow by passing `--json '{"git_source":{"branch":"main"}}'` |
| `App source is not a Git repository` / deploy asks for source path | App was created without a Git source; edit app settings → Configure Git repository (public repo URL + branch) |
| `user token passthrough not enabled` / missing `x-forwarded-access-token` | Workspace user authorization disabled or `postgres` scope not added in app Settings → User authorization; user must consent |
| `Failed to obtain Lakebase OAuth credential (HTTP 403)` | OBO token lacks `postgres` scope, or `LAKEBASE_ENDPOINT` not resolved (resource key must be `postgres`) |
| `TypeError: Failed to parse URL from dbc-....cloud.databricks.com/api/2.0/postgres/credentials` / `ERR_INVALID_URL` | Databricks Apps injects `DATABRICKS_HOST` **without** `https://`. Backend normalizes it in `backend/src/common/databricks-host.ts`; if you see this on an older deployment, redeploy after pulling that fix |
| `Missing required environment variable: LAKEBASE_ENDPOINT` | `postgres` app resource missing or named differently — re-add resource with key `postgres` |
| `permission denied for schema planora` | User's Lakebase OAuth role / `planora_app_user` grants missing; or connected through a `-pooler` host (must use direct host, port 5432) |
| 502 Bad Gateway right after deploy | App crashed or not listening on `0.0.0.0:$DATABRICKS_APP_PORT`; check `databricks apps logs planora` |
| Health check failed `/api/health` | App crashed during startup or `npm run build` failed; check logs |
| Build fails fetching npm packages | Free Edition restricts outbound internet to trusted domains; verify registry access or pin dependencies |
| `An app with the same name already exists` | App already exists — reuse it or choose a unique `app_name` (paid bundle path) |
| Private repo deploy fails | App service principal needs a Git credential; use a public repo on Free Edition |
| Repo too large / file too large | Never commit `node_modules/`, `dist/`, or `.env` (each file must be < 10 MB) |
