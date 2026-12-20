import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  createProjectApi,
  fetchProjects,
  type CreateProjectRequest,
} from '../api/projects';
import {
  INITIAL_TASKS,
  INITIAL_TEAM,
} from '../data/mockProjectData';
import type {
  PriorityLevel,
  Project,
  ProjectCategory,
  ProjectTask,
  TeamMember,
  WorkStatus,
} from '../types/project';
import { getInitials } from '../utils/formatters';

export const loadProjects = createAsyncThunk<Project[], void, { rejectValue: string }>(
  'workspace/loadProjects',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchProjects();
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to load projects',
      );
    }
  },
);

export const createProjectAsync = createAsyncThunk<
  Project,
  CreateProjectRequest,
  { rejectValue: string }
>('workspace/createProject', async (payload, { rejectWithValue }) => {
  try {
    return await createProjectApi(payload);
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : 'Failed to create project',
    );
  }
});

interface WorkspaceState {
  projects: Project[];
  projectsLoading: boolean;
  projectsError: string | null;
  tasks: ProjectTask[];
  team: TeamMember[];
  selectedProjectId: string | null;
  selectedTaskId: string | null;
  projectStatusFilter: WorkStatus | 'All';
  taskStatusFilter: WorkStatus | 'All';
  taskPriorityFilter: PriorityLevel | 'All';
}

const initialState: WorkspaceState = {
  projects: [],
  projectsLoading: true,
  projectsError: null,
  tasks: INITIAL_TASKS,
  team: INITIAL_TEAM,
  selectedProjectId: null,
  selectedTaskId: null,
  projectStatusFilter: 'All',
  taskStatusFilter: 'All',
  taskPriorityFilter: 'All',
};

const AVATAR_PALETTES = [
  { bg: '#e6f5ee', text: '#135036' },
  { bg: '#f6d5cb', text: '#8c3723' },
  { bg: '#dcd9f6', text: '#42368d' },
  { bg: '#f7e5c4', text: '#7c5308' },
  { bg: '#d9ecc9', text: '#2c5a18' },
];

interface AddProjectPayload {
  name: string;
  owner: string;
  category: ProjectCategory;
  priority: PriorityLevel;
  dueDate: string;
  description: string;
}

interface AddTaskPayload {
  title: string;
  projectId: string;
  assignee: string;
  priority: PriorityLevel;
  dueDate: string;
  estimatedHours: number;
  description: string;
}

interface AddMemberPayload {
  name: string;
  role: string;
  assignedProject: string;
  currentTask: string;
}

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setSelectedProjectId(state, action: PayloadAction<string | null>) {
      state.selectedProjectId = action.payload;
    },
    setSelectedTaskId(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
    setProjectStatusFilter(state, action: PayloadAction<WorkStatus | 'All'>) {
      state.projectStatusFilter = action.payload;
    },
    setTaskStatusFilter(state, action: PayloadAction<WorkStatus | 'All'>) {
      state.taskStatusFilter = action.payload;
    },
    setTaskPriorityFilter(state, action: PayloadAction<PriorityLevel | 'All'>) {
      state.taskPriorityFilter = action.payload;
    },
    resetFilters(state) {
      state.projectStatusFilter = 'All';
      state.taskStatusFilter = 'All';
      state.taskPriorityFilter = 'All';
    },
    addProject(state, action: PayloadAction<AddProjectPayload>) {
      const palette = AVATAR_PALETTES[state.projects.length % AVATAR_PALETTES.length];
      const nextCode = `PL-${String(state.projects.length + 1).padStart(2, '0')}`;
      state.projects.unshift({
        id: `prj-${Date.now()}`,
        code: nextCode,
        name: action.payload.name,
        owner: action.payload.owner,
        ownerInitials: getInitials(action.payload.owner),
        ownerBg: palette.bg,
        category: action.payload.category,
        status: 'In Progress',
        priority: action.payload.priority,
        progress: 10,
        dueDate: action.payload.dueDate || 'Dec 20, 2026',
        completedTasks: 1,
        totalTasks: 10,
        description: action.payload.description,
      });
    },
    updateProjectStatus(
      state,
      action: PayloadAction<{ id: string; status: WorkStatus }>
    ) {
      const project = state.projects.find((p) => p.id === action.payload.id);
      if (project) {
        project.status = action.payload.status;
        if (action.payload.status === 'Completed') {
          project.progress = 100;
          project.completedTasks = project.totalTasks;
        } else if (action.payload.status === 'Pending' && project.progress === 100) {
          project.progress = 30;
          project.completedTasks = Math.max(1, Math.floor(project.totalTasks * 0.3));
        } else if (action.payload.status === 'In Progress' && project.progress === 100) {
          project.progress = 68;
          project.completedTasks = Math.max(1, Math.floor(project.totalTasks * 0.68));
        }
      }
    },
    addTask(state, action: PayloadAction<AddTaskPayload>) {
      const project =
        state.projects.find((p) => p.id === action.payload.projectId) ??
        state.projects[0];
      const member = state.team.find((m) => m.name === action.payload.assignee);
      const nextNum = 104 + state.tasks.length;
      state.tasks.unshift({
        id: `tsk-${Date.now()}`,
        taskCode: `TSK-${nextNum}`,
        title: action.payload.title,
        projectId: project?.id ?? 'prj-101',
        projectName: project?.name ?? 'General Workspace',
        assignee: action.payload.assignee,
        assigneeInitials: member?.initials ?? getInitials(action.payload.assignee),
        assigneeBg: member?.avatarBg ?? '#e6f5ee',
        status: 'In Progress',
        priority: action.payload.priority,
        dueDate: action.payload.dueDate || 'Dec 15, 2026',
        estimatedHours: action.payload.estimatedHours || 6,
        description: action.payload.description,
      });
      if (project) {
        project.totalTasks += 1;
        project.progress = Math.round(
          (project.completedTasks / Math.max(1, project.totalTasks)) * 100
        );
      }
    },
    updateTaskStatus(
      state,
      action: PayloadAction<{ id: string; status: WorkStatus }>
    ) {
      const task = state.tasks.find((t) => t.id === action.payload.id);
      if (!task) return;
      const wasCompleted = task.status === 'Completed';
      const nowCompleted = action.payload.status === 'Completed';
      task.status = action.payload.status;

      // Sync matching team member row if present
      const member = state.team.find((m) => m.name === task.assignee);
      if (member) {
        member.status = action.payload.status;
        if (!wasCompleted && nowCompleted) {
          member.tasksCompleted = Math.min(
            member.tasksTotal,
            member.tasksCompleted + 1
          );
        } else if (wasCompleted && !nowCompleted) {
          member.tasksCompleted = Math.max(0, member.tasksCompleted - 1);
        }
      }

      // Sync parent project counts & percentage
      const project = state.projects.find((p) => p.id === task.projectId);
      if (project && wasCompleted !== nowCompleted) {
        project.completedTasks = Math.max(
          0,
          Math.min(
            project.totalTasks,
            project.completedTasks + (nowCompleted ? 1 : -1)
          )
        );
        project.progress = Math.round(
          (project.completedTasks / Math.max(1, project.totalTasks)) * 100
        );
      }
    },
    addTeamMember(state, action: PayloadAction<AddMemberPayload>) {
      const palette = AVATAR_PALETTES[state.team.length % AVATAR_PALETTES.length];
      state.team.unshift({
        id: `tm-${Date.now()}`,
        name: action.payload.name,
        role: action.payload.role,
        initials: getInitials(action.payload.name),
        avatarBg: palette.bg,
        avatarText: palette.text,
        assignedProject: action.payload.assignedProject || 'Build Analytics Dashboard',
        currentTask: action.payload.currentTask || 'Sprint onboarding tasks',
        status: 'In Progress',
        tasksCompleted: 0,
        tasksTotal: 4,
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProjects.pending, (state) => {
        state.projectsLoading = true;
        state.projectsError = null;
      })
      .addCase(loadProjects.fulfilled, (state, action) => {
        state.projectsLoading = false;
        state.projects = action.payload;
        state.projectsError = null;
      })
      .addCase(loadProjects.rejected, (state, action) => {
        state.projectsLoading = false;
        state.projectsError = action.payload ?? 'Failed to load projects';
      })
      .addCase(createProjectAsync.fulfilled, (state, action) => {
        state.projects.unshift(action.payload);
      });
  },
});

export const {
  setSelectedProjectId,
  setSelectedTaskId,
  setProjectStatusFilter,
  setTaskStatusFilter,
  setTaskPriorityFilter,
  resetFilters,
  addProject,
  updateProjectStatus,
  addTask,
  updateTaskStatus,
  addTeamMember,
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
