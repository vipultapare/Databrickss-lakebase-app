import type { NotificationType } from './common.types';

/** Maps to `planora.notifications`. */
export interface NotificationEntity {
  id: string;
  user_id: string;
  title: string;
  subtitle: string;
  notif_type: NotificationType;
  is_read: boolean;
  created_at: Date;
}
