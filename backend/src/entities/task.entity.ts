import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { PriorityLevel, WorkStatus } from './common.types';
import { ProjectEntity } from './project.entity';
import { UserEntity } from './user.entity';

@Entity({ schema: 'planora', name: 'tasks' })
export class TaskEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'task_code', type: 'text', unique: true })
  task_code: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ name: 'project_id', type: 'uuid' })
  project_id: string;

  @ManyToOne(() => ProjectEntity, (project) => project.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: ProjectEntity;

  @Column({ name: 'assignee_id', type: 'uuid', nullable: true })
  assignee_id: string | null;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'assignee_id' })
  assignee?: UserEntity | null;

  @Column({ type: 'text', default: 'In Progress' })
  status: WorkStatus;

  @Column({ type: 'text', default: 'Medium' })
  priority: PriorityLevel;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  due_date: string | null;

  @Column({ name: 'estimated_hours', type: 'numeric', precision: 6, scale: 2, default: 0 })
  estimated_hours: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completed_at: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updated_at: Date;
}
