import { JobTitleEntity } from './job-title.entity';
import { MessageEntity } from './message.entity';
import { NotificationEntity } from './notification.entity';
import { ProjectMemberEntity } from './project-member.entity';
import { ProjectEntity } from './project.entity';
import { ReminderEntity } from './reminder.entity';
import { RoleEntity } from './role.entity';
import { TaskEntity } from './task.entity';
import { TimeLogEntity } from './time-log.entity';
import { UserEntity } from './user.entity';

export * from './common.types';
export {
  JobTitleEntity,
  MessageEntity,
  NotificationEntity,
  ProjectEntity,
  ProjectMemberEntity,
  ReminderEntity,
  RoleEntity,
  TaskEntity,
  TimeLogEntity,
  UserEntity,
};

export const PLANORA_ENTITIES = [
  RoleEntity,
  JobTitleEntity,
  UserEntity,
  ProjectEntity,
  ProjectMemberEntity,
  TaskEntity,
  ReminderEntity,
  NotificationEntity,
  MessageEntity,
  TimeLogEntity,
];
