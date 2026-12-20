import type { RoleCode } from './common.types';

/** Maps to `planora.roles`. */
export interface RoleEntity {
  id: string;
  code: RoleCode | string;
  name: string;
  description: string;
  can_view_all: boolean;
  created_at: Date;
}
