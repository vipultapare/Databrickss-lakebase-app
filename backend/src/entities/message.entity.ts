/** Maps to `planora.messages`. */
export interface MessageEntity {
  id: string;
  sender_id: string;
  recipient_id: string;
  project_id: string | null;
  body: string;
  is_read: boolean;
  created_at: Date;
}
