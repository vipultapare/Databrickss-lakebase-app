import { useEffect, useMemo } from 'react';
import { Alert, Button } from '@mui/material';
import {
  CalendarClock,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  Gauge,
  LayoutDashboard,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Video,
  type LucideIcon,
} from 'lucide-react';
import {
  ChartCard,
  DashboardCard,
  DataTable,
  Dropdown,
  LoadingState,
  ProgressBar,
  ProjectCard,
  StatusBadge,
  type DropdownOption,
  type TableColumn,
} from '../components/common';
import { DashboardModals } from '../components/dashboard/DashboardModals';
import { ProjectAnalyticsChart } from '../components/dashboard/ProjectAnalyticsChart';
import { ProjectProgressChart } from '../components/dashboard/ProjectProgressChart';
import { TimeTrackerCard } from '../components/dashboard/TimeTrackerCard';
import { UPCOMING_REMINDERS } from '../data/mockProjectData';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  openModal,
  setActiveReminderId,
  setSearchQuery,
  setSimulatingLoad,
  showToast,
} from '../store/uiSlice';
import {
  loadProjects,
  resetFilters,
  setSelectedProjectId,
  setSelectedTaskId,
  setTaskPriorityFilter,
  setTaskStatusFilter,
} from '../store/workspaceSlice';
import type {
  PriorityLevel,
  Project,
  ProjectCategory,
  ProjectTask,
  WorkStatus,
} from '../types/project';
import { exportToCsv } from '../utils/formatters';

const CATEGORY_VISUALS: Record<
  ProjectCategory,
  { icon: LucideIcon; color: string; bg: string }
> = {
  Platform: { icon: Code2, color: '#2b59c3', bg: '#ebf1fd' },
  Onboarding: { icon: Compass, color: '#1b7a68', bg: '#e6f5f2' },
  Dashboard: { icon: LayoutDashboard, color: '#2a8f5e', bg: '#e8f6ee' },
  Performance: { icon: Gauge, color: '#c4830a', bg: '#fef5e1' },
  'QA & Release': { icon: ShieldCheck, color: '#6b4bc4', bg: '#f1ecfc' },
  'Data & AI': { icon: Sparkles, color: '#135036', bg: '#e6f5ee' },
};

const STATUS_FILTER_OPTIONS: DropdownOption<WorkStatus | 'All'>[] = [
  { label: 'All Statuses', value: 'All' },
  { label: 'Completed', value: 'Completed' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Pending', value: 'Pending' },
  { label: 'At Risk', value: 'At Risk' },
];

const PRIORITY_FILTER_OPTIONS: DropdownOption<PriorityLevel | 'All'>[] = [
  { label: 'All Priorities', value: 'All' },
  { label: 'Urgent', value: 'Urgent' },
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

export function DashboardPage() {
  const dispatch = useAppDispatch();
  const projects = useAppSelector((state) => state.workspace.projects);
  const projectsLoading = useAppSelector(
    (state) => state.workspace.projectsLoading
  );
  const projectsError = useAppSelector((state) => state.workspace.projectsError);
  const tasks = useAppSelector((state) => state.workspace.tasks);
  const team = useAppSelector((state) => state.workspace.team);
  const taskStatusFilter = useAppSelector((state) => state.workspace.taskStatusFilter);
  const taskPriorityFilter = useAppSelector(
    (state) => state.workspace.taskPriorityFilter
  );
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const isSimulatingLoad = useAppSelector((state) => state.ui.isSimulatingLoad);

  const primaryReminder = UPCOMING_REMINDERS[0];

  useEffect(() => {
    void dispatch(loadProjects());
  }, [dispatch]);

  // Overview KPIs derived directly from Lakebase RLS-filtered projects
  const kpiStats = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter((p) => p.status === 'Completed').length;
    const active = projects.filter((p) => p.status === 'In Progress').length;
    const pending = projects.filter(
      (p) => p.status === 'Pending' || p.status === 'At Risk'
    ).length;
    return { total, completed, active, pending };
  }, [projects]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus =
        taskStatusFilter === 'All' || task.status === taskStatusFilter;
      const matchesPriority =
        taskPriorityFilter === 'All' || task.priority === taskPriorityFilter;
      const matchesQuery =
        !query ||
        task.taskCode.toLowerCase().includes(query) ||
        task.title.toLowerCase().includes(query) ||
        task.projectName.toLowerCase().includes(query) ||
        task.assignee.toLowerCase().includes(query);
      return matchesStatus && matchesPriority && matchesQuery;
    });
  }, [tasks, taskStatusFilter, taskPriorityFilter, searchQuery]);

  const handleOpenProject = (project: Project) => {
    dispatch(setSelectedProjectId(project.id));
    dispatch(openModal('projectDetail'));
  };

  const handleOpenTask = (task: ProjectTask) => {
    dispatch(setSelectedTaskId(task.id));
    dispatch(openModal('taskDetail'));
  };

  const handleExportCsv = () => {
    exportToCsv(
      'planora-tasks.csv',
      ['Task Code', 'Title', 'Project', 'Assignee', 'Due Date', 'Priority', 'Status'],
      filteredTasks.map((t) => [
        t.taskCode,
        t.title,
        t.projectName,
        t.assignee,
        t.dueDate,
        t.priority,
        t.status,
      ])
    );
    dispatch(showToast(`Exported ${filteredTasks.length} tasks to CSV`));
  };

  const handleRefresh = () => {
    dispatch(setSimulatingLoad(true));
    window.setTimeout(() => {
      dispatch(setSimulatingLoad(false));
      dispatch(showToast('Workspace data refreshed'));
    }, 600);
  };

  const taskColumns: TableColumn<ProjectTask>[] = [
    {
      key: 'taskCode',
      label: 'ID',
      sortable: true,
      sortValue: (row) => row.taskCode,
      render: (row) => (
        <span className="font-mono text-xs font-bold text-[#135036]">
          {row.taskCode}
        </span>
      ),
    },
    {
      key: 'title',
      label: 'Task Title',
      sortable: true,
      sortValue: (row) => row.title,
      render: (row) => (
        <div className="min-w-[190px]">
          <p className="line-clamp-1 font-semibold text-[#141c18]">{row.title}</p>
          <p className="mt-0.5 text-xs text-[#7c8781]">{row.projectName}</p>
        </div>
      ),
    },
    {
      key: 'assignee',
      label: 'Assigned Employee',
      sortable: true,
      hideOnMobile: true,
      sortValue: (row) => row.assignee,
      render: (row) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#141c18]"
            style={{ backgroundColor: row.assigneeBg }}
          >
            {row.assigneeInitials}
          </span>
          <span className="text-[13px] font-medium text-[#2c3832]">{row.assignee}</span>
        </div>
      ),
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      hideOnMobile: true,
      sortValue: (row) => row.dueDate,
      render: (row) => (
        <span className="whitespace-nowrap text-xs font-medium text-[#68756e]">
          {row.dueDate}
        </span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      sortValue: (row) => row.priority,
      render: (row) => <StatusBadge label={row.priority} variant="priority" />,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      align: 'right',
      sortValue: (row) => row.status,
      render: (row) => <StatusBadge label={row.status} />,
    },
  ];

  const hasActiveFilters =
    taskStatusFilter !== 'All' ||
    taskPriorityFilter !== 'All' ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Page Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-[#141c18] sm:text-[32px]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#78847e]">
            Plan, prioritize, and accomplish your team&apos;s projects with ease.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="contained"
            startIcon={<Plus className="h-4 w-4" />}
            onClick={() => dispatch(openModal('newProject'))}
          >
            Add Project
          </Button>
          <Button
            variant="outlined"
            startIcon={<Download className="h-4 w-4" />}
            onClick={handleExportCsv}
          >
            Export Data
          </Button>
        </div>
      </div>

      {/* Row 1: 4 Project Overview KPI Cards */}
      {projectsError ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => void dispatch(loadProjects())}
            >
              Retry
            </Button>
          }
        >
          Could not load your Lakebase projects: {projectsError}
        </Alert>
      ) : null}

      {isSimulatingLoad || projectsLoading ? (
        <LoadingState variant="cards" />
      ) : (
        <section
          aria-label="Project overview metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <DashboardCard
            title="Total Projects"
            value={kpiStats.total}
            trendValue="5"
            subtitle="Increased from last month"
            variant="hero"
            actionTooltip="Reset filters"
            onAction={() => dispatch(resetFilters())}
          />
          <DashboardCard
            title="Completed Projects"
            value={kpiStats.completed}
            trendValue="6"
            subtitle="Increased from last month"
            actionTooltip="Show completed tasks"
            onAction={() => dispatch(setTaskStatusFilter('Completed'))}
          />
          <DashboardCard
            title="Active Projects"
            value={kpiStats.active}
            trendValue="2"
            subtitle="Increased from last month"
            actionTooltip="Show in-progress tasks"
            onAction={() => dispatch(setTaskStatusFilter('In Progress'))}
          />
          <DashboardCard
            title="Pending Projects"
            value={kpiStats.pending}
            subtitle="On discuss"
            actionTooltip="Show pending tasks"
            onAction={() => dispatch(setTaskStatusFilter('Pending'))}
          />
        </section>
      )}

      {/* Row 2: Project Analytics + Upcoming Reminders + Projects List */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <ProjectAnalyticsChart />
        </div>

        {/* Upcoming Reminders */}
        <div className="xl:col-span-3">
          <ChartCard title="Reminders" className="h-full">
            <div className="flex h-full flex-col justify-between gap-4">
              <div>
                <p className="text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#135036]">
                  {primaryReminder.title}
                </p>
                <p className="mt-1.5 text-xs font-medium text-[#7b8781]">
                  Time : {primaryReminder.timeRange}
                </p>

                <div className="mt-4 space-y-2 border-t border-[#eff2f0] pt-3">
                  {UPCOMING_REMINDERS.slice(1).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        dispatch(setActiveReminderId(item.id));
                        dispatch(openModal('meeting'));
                      }}
                      className="flex w-full items-start gap-2 rounded-xl p-1.5 text-left transition-colors hover:bg-[#f4f8f6]"
                    >
                      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1c7c50]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#141c18]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#7c8781]">{item.timeRange}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  dispatch(setActiveReminderId(primaryReminder.id));
                  dispatch(openModal('meeting'));
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#135036] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0e3b27]"
              >
                <Video className="h-4 w-4" />
                Start Meeting
              </button>
            </div>
          </ChartCard>
        </div>

        {/* Projects list using reusable ProjectCard + ProgressBar */}
        <div className="xl:col-span-3">
          <ChartCard
            title="Project"
            className="h-full"
            action={
              <button
                type="button"
                onClick={() => dispatch(openModal('newProject'))}
                className="inline-flex items-center gap-1 rounded-full border border-[#dce3df] bg-white px-3 py-1 text-xs font-semibold text-[#141c18] transition-colors hover:border-[#135036] hover:text-[#135036]"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            }
          >
            <div className="space-y-2.5">
              {projects.slice(0, 5).map((project) => {
                const visual = CATEGORY_VISUALS[project.category] ?? CATEGORY_VISUALS.Platform;
                return (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    icon={visual.icon}
                    accentColor={visual.color}
                    accentBg={visual.bg}
                    compact
                    onClick={() => handleOpenProject(project)}
                  />
                );
              })}
            </div>
          </ChartCard>
        </div>
      </section>

      {/* Row 3: Team Collaboration + Project Progress Gauge + Time Tracker */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ChartCard
            title="Team Collaboration"
            subtitle="Assigned projects & task completion"
            className="h-full"
            action={
              <button
                type="button"
                onClick={() => dispatch(openModal('addMember'))}
                className="inline-flex items-center gap-1 rounded-full border border-[#dce3df] bg-white px-3 py-1.5 text-xs font-semibold text-[#141c18] transition-colors hover:border-[#135036] hover:text-[#135036]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Member
              </button>
            }
          >
            <div className="space-y-3">
              {team.slice(0, 4).map((member) => {
                const completionPct = Math.round(
                  (member.tasksCompleted / Math.max(1, member.tasksTotal)) * 100
                );
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[#f6f9f7]"
                  >
                    <span
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: member.avatarBg,
                        color: member.avatarText,
                      }}
                    >
                      {member.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-semibold text-[#141c18]">
                          {member.name}
                        </p>
                        <StatusBadge label={member.status} />
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#7c8781]">
                        Working on{' '}
                        <span className="font-medium text-[#2c3832]">
                          {member.currentTask}
                        </span>
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <ProgressBar value={completionPct} tone="emerald" />
                        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[#5d6a63] tabular-nums">
                          <CheckCircle2 className="h-3 w-3 text-[#1c7c50]" />
                          {member.tasksCompleted}/{member.tasksTotal}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>

        <div className="xl:col-span-4">
          <ProjectProgressChart />
        </div>

        <div className="xl:col-span-3">
          <TimeTrackerCard />
        </div>
      </section>

      {/* Row 4: Recent Tasks DataTable */}
      <ChartCard
        title="Recent Tasks"
        subtitle={`Showing ${filteredTasks.length} of ${tasks.length} team tasks`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Dropdown
              value={taskStatusFilter}
              options={STATUS_FILTER_OPTIONS}
              onChange={(val) => dispatch(setTaskStatusFilter(val))}
              ariaLabel="Filter tasks by status"
            />
            <Dropdown
              value={taskPriorityFilter}
              options={PRIORITY_FILTER_OPTIONS}
              onChange={(val) => dispatch(setTaskPriorityFilter(val))}
              ariaLabel="Filter tasks by priority"
            />
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  dispatch(resetFilters());
                  dispatch(setSearchQuery(''));
                }}
                className="rounded-full px-2.5 py-1 text-xs font-semibold text-[#135036] hover:bg-[#e6f5ee]"
              >
                Clear
              </button>
            ) : null}
            <Button
              variant="contained"
              size="small"
              startIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => dispatch(openModal('newTask'))}
              sx={{ py: 0.7, px: 1.75, fontSize: '0.78rem' }}
            >
              Add Task
            </Button>
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh dashboard"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#dfe5e1] bg-white text-[#5c6862] transition-colors hover:border-[#135036] hover:text-[#135036]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSimulatingLoad ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        }
      >
        <DataTable
          rows={filteredTasks}
          columns={taskColumns}
          loading={isSimulatingLoad}
          onRowClick={handleOpenTask}
          defaultSortKey="taskCode"
          defaultSortDir="desc"
        />
      </ChartCard>

      <DashboardModals />
    </div>
  );
}
