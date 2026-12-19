# Planora — Project Management & Team Performance Portal

A modern, responsive SaaS **Project Management & Team Performance Portal** built incrementally with **React, TypeScript, Vite, Material UI, Tailwind CSS v4, Redux Toolkit, Recharts, and Lucide React**.

Future phases will integrate a **NestJS** backend with **Databricks SSO (OAuth / OBO)**, **Lakebase (PostgreSQL)** with **Row-Level Security (RLS)**, **Unity Catalog**, and **Databricks Genie AI**.

---

## Documentation

- **[Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)** — All 10 normalized `planora` Lakebase tables, Mermaid ER diagram, design decisions, and full DDL.
- **[Lakebase OAuth & OBO Setup Guide](docs/LAKEBASE_OAUTH_SETUP.md)** — Completed setup steps for Databricks workspace entitlements, `databricks_auth`, `planora_app_user`, per-user OAuth roles, and upcoming RLS / NestJS roadmap.

---

## Phase 1 Tech Stack (Frontend)

- **Framework:** React 19 + TypeScript + Vite
- **UI & Styling:** Material UI (MUI) + Tailwind CSS v4 (CSS Cascade Layers without Preflight conflicts)
- **State Management:** Redux Toolkit (`react-redux`)
- **Routing:** React Router
- **Charts:** Recharts
- **Icons:** Lucide React

---

## Project Structure

```text
src/
├── components/
│   ├── common/      # Reusable UI components (Sidebar, Header, DashboardCard, ProjectCard,
│   │                # DataTable, SearchBar, StatusBadge, Modal, Dropdown, ChartCard,
│   │                # ProgressBar, LoadingState)
│   └── dashboard/   # Dashboard charts, Time Tracker, and modal workflows
├── data/            # Realistic Phase 1 mock data
├── hooks/           # Custom hooks (e.g., useProductivityTimer)
├── layouts/         # MainLayout (collapsible Sidebar + Header + Toast Snackbar)
├── pages/           # DashboardPage and placeholder views for future phases
├── routes/          # AppRoutes configuration
├── store/           # Redux Toolkit store, typed hooks, uiSlice, workspaceSlice
├── theme/           # Centralized MUI theme tokens
├── types/           # Shared TypeScript interfaces
└── utils/           # Pure helpers (time formatter, initials, CSV export)
docs/
├── DATABASE_SCHEMA.md
└── LAKEBASE_OAUTH_SETUP.md
```

---

## Running Locally

```bash
npm install
npm run dev
```

Build and type-check for production:

```bash
npm run build
```

---

## Current Phase Status

- **Phase 1 (Complete):** Frontend shell, reusable component library, Redux Toolkit state, and interactive Project Management Dashboard using mock data.
- **Database & RLS Prep (Complete):** Normalized Lakebase schema (10 tables), workspace user entitlements (Consumer access only), `planora_app_user` role, per-user OAuth mappings, multi-manager RLS (`db/migrations/001`–`004`), and automatic `projects.progress` trigger.
- **Next:** Register Databricks OAuth App connection, then build the NestJS backend (SSO + OBO + auto-provisioning + REST APIs).
