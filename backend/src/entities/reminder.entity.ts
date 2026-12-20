import type { ReminderType } from './common.types';

/** Maps to `planora.reminders`. */
export interface ReminderEntity {
  id: string;
  project_id: string | null;
  title: string;
  subtitle: string;
  reminder_type: ReminderType;
  starts_at: Date;
  ends_at: Date | null;
  notes: string;
  created_by: string | null;
  created_at: Date;
}
