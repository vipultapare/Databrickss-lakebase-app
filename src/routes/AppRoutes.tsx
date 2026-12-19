import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { DashboardPage } from '../pages/DashboardPage';
import { PlaceholderPage } from '../pages/PlaceholderPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route
          path="/projects"
          element={
            <PlaceholderPage
              title="Projects Workspace"
              description="Dedicated project boards, milestone timelines, resource allocation, and portfolio filtering will be added in Phase 2."
              phase="Phase 2"
            />
          }
        />
        <Route
          path="/tasks"
          element={
            <PlaceholderPage
              title="Task Management"
              description="Full Kanban boards, list views, task dependencies, and bulk status actions are scheduled for Phase 3."
              phase="Phase 3"
            />
          }
        />
        <Route
          path="/calendar"
          element={
            <PlaceholderPage
              title="Project Calendar"
              description="Shared sprint calendars, release milestones, deadline tracking, and meeting schedules will live here."
              phase="Phase 4"
            />
          }
        />
        <Route
          path="/analytics"
          element={
            <PlaceholderPage
              title="Team & Delivery Analytics"
              description="Velocity reports, completion forecasts, and Databricks Genie AI natural-language analytics over Lakebase & Unity Catalog."
              phase="Phase 5"
            />
          }
        />
        <Route
          path="/team"
          element={
            <PlaceholderPage
              title="Team Directory"
              description="Member profiles, capacity heatmaps, project assignments, and performance summaries will be implemented here."
              phase="Phase 6"
            />
          }
        />
        <Route
          path="/settings"
          element={
            <PlaceholderPage
              title="Workspace Settings"
              description="SSO authentication, RBAC/RLS permissions, notifications, and NestJS backend configuration will be wired in upcoming phases."
              phase="Upcoming"
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
