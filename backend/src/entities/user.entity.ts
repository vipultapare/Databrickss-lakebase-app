/** Maps to `planora.users`. */
export interface UserEntity {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  job_title_id: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: Date;
}
