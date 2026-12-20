import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { PriorityLevel, WorkStatus } from '../../entities';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsOptional()
  @IsIn(['Completed', 'In Progress', 'Pending', 'At Risk'])
  status?: WorkStatus;

  @IsOptional()
  @IsIn(['Low', 'Medium', 'High', 'Urgent'])
  priority?: PriorityLevel;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  code?: string;
}
