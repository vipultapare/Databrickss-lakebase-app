import type { ProjectRole } from './common.types';

/** Maps to `planora.project_members`. */
export interface ProjectMemberEntity {
  project_id: string;
  user_id: string;
  project_role: ProjectRole;
  added_at: Date;
}
