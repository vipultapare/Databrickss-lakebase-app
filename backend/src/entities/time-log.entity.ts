import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProjectEntity } from './project.entity';
import { TaskEntity } from './task.entity';
import { UserEntity } from './user.entity';

@Entity({ schema: 'planora', name: 'time_logs' })
export class TimeLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  user_id: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  project_id: string | null;

  @ManyToOne(() => ProjectEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'project_id' })
  project?: ProjectEntity | null;

  @Column({ name: 'task_id', type: 'uuid', nullable: true })
  task_id: string | null;

  @ManyToOne(() => TaskEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'task_id' })
  task?: TaskEntity | null;

  @Column({ name: 'started_at', type: 'timestamptz', default: () => 'now()' })
  started_at: Date;

  @Column({ name: 'ended_at', type: 'timestamptz', nullable: true })
  ended_at: Date | null;

  @Column({ name: 'duration_secs', type: 'integer', default: 0 })
  duration_secs: number;

  @Column({ name: 'is_running', type: 'boolean', default: false })
  is_running: boolean;
}
