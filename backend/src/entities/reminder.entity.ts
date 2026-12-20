import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { ReminderType } from './common.types';
import { ProjectEntity } from './project.entity';
import { UserEntity } from './user.entity';

@Entity({ schema: 'planora', name: 'reminders' })
export class ReminderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  project_id: string | null;

  @ManyToOne(() => ProjectEntity, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: ProjectEntity | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', default: '' })
  subtitle: string;

  @Column({ name: 'reminder_type', type: 'text' })
  reminder_type: ReminderType;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  starts_at: Date;

  @Column({ name: 'ends_at', type: 'timestamptz', nullable: true })
  ends_at: Date | null;

  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  created_by: string | null;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator?: UserEntity | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;
}
