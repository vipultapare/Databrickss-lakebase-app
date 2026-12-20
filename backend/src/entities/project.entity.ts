import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { PriorityLevel, WorkStatus } from './common.types';
import { TaskEntity } from './task.entity';
import { UserEntity } from './user.entity';

@Entity({ schema: 'planora', name: 'projects' })
export class ProjectEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  code: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  owner_id: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'owner_id' })
  owner?: UserEntity;

  @Column({ type: 'text' })
  category: string;

  @Column({ type: 'text', default: 'In Progress' })
  status: WorkStatus;

  @Column({ type: 'text', default: 'Medium' })
  priority: PriorityLevel;

  @Column({ type: 'smallint', default: 0 })
  progress: number;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  due_date: string | null;

  @Column({ type: 'text', default: '' })
  description: string;

  @OneToMany(() => TaskEntity, (task) => task.project)
  tasks?: TaskEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updated_at: Date;
}
