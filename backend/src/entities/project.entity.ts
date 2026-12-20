import type { PriorityLevel, WorkStatus } from './common.types';

/** Maps to `planora.projects`. */
export interface ProjectEntity {
  id: string;
  code: string;
  name: string;
  owner_id: string;
  category: string;
  status: WorkStatus;
  priority: PriorityLevel;
  progress: number;
  due_date: string | null;
  description: string;
  created_at: Date;
  updated_at: Date;
}
