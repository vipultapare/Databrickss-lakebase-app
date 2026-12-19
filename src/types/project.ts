export type WorkStatus = 'Completed' | 'In Progress' | 'Pending' | 'At Risk';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ProjectCategory =
  | 'Platform'
  | 'Onboarding'
  | 'Dashboard'
  | 'Performance'
  | 'QA & Release'
  | 'Data & AI';

export type AnalyticsRange = 'week' | 'month' | 'quarter';

export interface Project {
  id: string;
  code: string;
  name: string;
  owner: string;
  ownerInitials: string;
  ownerBg: string;
  category: ProjectCategory;
  status: WorkStatus;
  priority: PriorityLevel;
  progress: number;
  dueDate: string;
  completedTasks: number;
  totalTasks: number;
  description: string;
}

export interface ProjectTask {
  id: string;
  taskCode: string;
  title: string;
  projectId: string;
  projectName: string;
  assignee: string;
  assigneeInitials: string;
  assigneeBg: string;
  status: WorkStatus;
  priority: PriorityLevel;
  dueDate: string;
  estimatedHours: number;
  description: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  avatarBg: string;
  avatarText: string;
  assignedProject: string;
  currentTask: string;
  status: WorkStatus;
  tasksCompleted: number;
  tasksTotal: number;
}

export interface AnalyticsPoint {
  label: string;
  activity: number;
  completed: number;
  inProgress: number;
  variant: 'striped' | 'solid' | 'mint' | 'dark';
  highlight?: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  subtitle: string;
  timeRange: string;
  type: 'meeting' | 'deadline' | 'review';
  projectName: string;
  notes: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
  type: 'project' | 'task' | 'meeting';
}

export interface MessageItem {
  id: string;
  sender: string;
  initials: string;
  avatarBg: string;
  preview: string;
  time: string;
  unread: boolean;
}

export type ActiveModalType =
  | 'none'
  | 'newProject'
  | 'newTask'
  | 'projectDetail'
  | 'taskDetail'
  | 'addMember'
  | 'meeting'
  | 'geniePreview'
  | 'logout';
