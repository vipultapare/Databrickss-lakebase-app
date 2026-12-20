import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { JobTitleEntity } from './job-title.entity';
import { RoleEntity } from './role.entity';

@Entity({ schema: 'planora', name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  email: string;

  @Column({ name: 'full_name', type: 'text' })
  full_name: string;

  @Column({ name: 'role_id', type: 'uuid' })
  role_id: string;

  @ManyToOne(() => RoleEntity)
  @JoinColumn({ name: 'role_id' })
  role?: RoleEntity;

  @Column({ name: 'job_title_id', type: 'uuid', nullable: true })
  job_title_id: string | null;

  @ManyToOne(() => JobTitleEntity, { nullable: true })
  @JoinColumn({ name: 'job_title_id' })
  job_title?: JobTitleEntity | null;

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatar_url: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;
}
