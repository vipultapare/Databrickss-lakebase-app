---
name: Planora Frontend UI
description: Use when changing the Planora React frontend. Covers React 19 + TypeScript + Vite conventions, MUI theme and Tailwind v4 cascade layer rules, Redux Toolkit store patterns, apiFetch and dev auth headers, shared components, routes, and wiring mock data to backend APIs.
---

# Planora Frontend UI

## Stack and entry points

- React 19 function components with TypeScript.
- Vite config in `vite.config.ts`: React + Tailwind v4 plugin; dev proxy `/api` -> `http://localhost:3000` with `/api` stripped.
- Entry chain: `src/main.tsx` -> `src/App.tsx` (`ThemeProvider` + `CssBaseline` + `BrowserRouter`) -> `src/routes/AppRoutes.tsx` -> `src/layouts/MainLayout.tsx`.

## Styling rules

- MUI is the component system. Theme tokens live in `src/theme/muiTheme.ts` (brand forest `#135036`, emerald/mint palette, radii, button/dialog/table overrides). Prefer theme palette and component overrides over hardcoded values.
- Tailwind v4 is imported **without preflight** in `src/index.css`:
  - `@layer theme, base, mui, components, utilities;`
  - imports only `tailwindcss/theme.css` and `tailwindcss/utilities.css`.
  - Do **not** add `@import "tailwindcss"` or preflight, and do not reorder the cascade layers — MUI must stay above base and below utilities as configured.
- Reuse CSS variables and classes from `src/index.css`: `--brand-*`, `--surface-*`, `--border-*`, `--text-*`, `--shadow-*`, `.deskflow-card`, `.deskflow-card-interactive`, `.deskflow-hero-card`, `.deskflow-wave-panel`.
- Use Tailwind utilities for layout, spacing, flex/grid, responsive visibility; use MUI components (Button, Dialog, Menu, Table, Popover, Tooltip, etc.) for interactive controls.

## Redux Toolkit

- Store: `src/store/index.ts`. Typed hooks `useAppDispatch` and `useAppSelector` live in `src/store/hooks.ts` — always use them instead of raw `useDispatch`/`useSelector`.
- Slices:
  - `uiSlice.ts` — UI/modal/toast state (inspect before adding fields).
  - `workspaceSlice.ts` — projects, tasks, team, filters, selections, `projectsLoading`, `projectsError`.
- Async API work uses `createAsyncThunk` with `rejectWithValue(message)` and `extraReducers` builder cases. Follow `loadProjects` and `createProjectAsync` as the canonical pattern.
- `workspaceSlice` initial state is still seeded from `src/data/mockProjectData.ts` (`INITIAL_PROJECTS`, `INITIAL_TASKS`, `INITIAL_TEAM`). When migrating a mock flow to an API, keep loading/error states and remove or stop dispatching the local mock reducer only after the API path works.

## API layer

- All HTTP goes through `apiFetch` in `src/api/client.ts`:
  - prefixes paths with `/api` (pass `'/projects'`, not `'/api/projects'`),
  - injects `X-Dev-Lakebase-Token` and `X-Dev-Lakebase-Email` from localStorage key `planora_dev_lakebase_auth`,
  - normalizes error bodies: NestJS `message` can be a string or string array.
- Add one module per resource in `src/api/<resource>.ts` (see `src/api/projects.ts`) with typed request/response functions.
- Dev auth helpers are in `src/api/client.ts` (`getDevLakebaseCredentials`, `setDevLakebaseCredentials`, `clearDevLakebaseCredentials`) and consumed by `src/components/common/DevAuthModal.tsx`.

## Shared types and helpers

- Domain types live in `src/types/project.ts`: `WorkStatus`, `PriorityLevel`, `ProjectCategory`, `Project`, `ProjectTask`, `TeamMember`, `AnalyticsPoint`, `ReminderItem`, `NotificationItem`, `MessageItem`, `ActiveModalType`.
- Keep string unions aligned with backend `backend/src/entities/common.types.ts` and DB CHECK constraints:
  - work status: `Completed`, `In Progress`, `Pending`, `At Risk`
  - priority: `Low`, `Medium`, `High`, `Urgent`
  - project category has no DB CHECK but frontend has `Platform`, `Onboarding`, `Dashboard`, `Performance`, `QA & Release`, `Data & AI`.
- Backend `ProjectResponse.category` is typed as `string`; narrow/cast intentionally if you add category-specific UI.
- Formatters live in `src/utils/formatters.ts`; initials and deterministic avatar colors are computed in the UI, not stored in the DB.

## Components and routes

- Reuse `src/components/common/` via the barrel `src/components/common/index.ts`: `Sidebar`, `Header`, `Modal`, `DataTable`, `ChartCard`, `DashboardCard`, `StatusBadge`, `ProgressBar`, `ProjectCard`, `SearchBar`, `Dropdown`, `LoadingState`, `DevAuthModal`.
- Dashboard-specific components (charts, time tracker, modal workflows) live in `src/components/dashboard/`.
- Add pages in `src/pages/` and register them in `src/routes/AppRoutes.tsx` inside the `MainLayout` route. Placeholder routes render `PlaceholderPage` with `title`, `description`, `phase`.
- Update `Sidebar`/`Header` navigation only when the new route should be user-visible.
- Modal state is keyed by `ActiveModalType`; inspect `uiSlice.ts` and `DashboardModals.tsx` before adding a new modal type.

## Checklist for a frontend change

1. Update shared types in `src/types/project.ts` if the data shape changes.
2. Add or extend the typed API wrapper in `src/api/`.
3. Add/modify slice reducers/thunks in `src/store/` and wire components with `useAppDispatch`/`useAppSelector`.
4. Reuse theme tokens, CSS classes, and common components; keep Tailwind/MUI layer rules intact.
5. Run `npm run build` from the repo root and fix TypeScript/Vite errors.
