/** Maps to `planora.time_logs`. */
export interface TimeLogEntity {
  id: string;
  user_id: string;
  project_id: string | null;
  task_id: string | null;
  started_at: Date;
  ended_at: Date | null;
  duration_secs: number;
  is_running: boolean;
}
