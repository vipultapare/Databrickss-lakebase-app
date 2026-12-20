import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import type { ProjectRole } from './common.types';
import { ProjectEntity } from './project.entity';
import { UserEntity } from './user.entity';

@Entity({ schema: 'planora', name: 'project_members' })
export class ProjectMemberEntity {
  @PrimaryColumn({ name: 'project_id', type: 'uuid' })
  project_id: string;

  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  user_id: string;

  @ManyToOne(() => ProjectEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: ProjectEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({ name: 'project_role', type: 'text', default: 'contributor' })
  project_role: ProjectRole;

  @CreateDateColumn({ name: 'added_at', type: 'timestamptz' })
  added_at: Date;
}
