import type { PriorityLevel, WorkStatus } from './common.types';

/** Maps to `planora.tasks`. */
export interface TaskEntity {
  id: string;
  task_code: string;
  title: string;
  project_id: string;
  assignee_id: string | null;
  status: WorkStatus;
  priority: PriorityLevel;
  due_date: string | null;
  estimated_hours: string;
  description: string;
  completed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
