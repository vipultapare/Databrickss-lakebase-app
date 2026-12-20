import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { AuthUserContext } from '../auth/auth.types';
import {
  ProjectEntity,
  ProjectMemberEntity,
  UserEntity,
  type PriorityLevel,
  type WorkStatus,
} from '../entities';
import { LakebaseService } from '../lakebase/lakebase.service';
import type { CreateProjectDto } from './dto/create-project.dto';

export interface ProjectResponse {
  id: string;
  code: string;
  name: string;
  owner: string;
  ownerInitials: string;
  ownerBg: string;
  category: string;
  status: WorkStatus;
  priority: PriorityLevel;
  progress: number;
  dueDate: string;
  completedTasks: number;
  totalTasks: number;
  description: string;
}

const AVATAR_BG_PALETTE = ['#e6f5ee', '#f6d5cb', '#dcd9f6', '#f7e5c4', '#d9ecc9'];

@Injectable()
export class ProjectsService {
  constructor(private readonly lakebase: LakebaseService) {}

  private getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'PL';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  private pickBgColor(seed: string): string {
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) | 0;
    }
    return AVATAR_BG_PALETTE[Math.abs(hash) % AVATAR_BG_PALETTE.length];
  }

  private formatDueDate(raw: string | Date | null): string {
    if (!raw) return 'TBD';
    const date = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(date.getTime())) return String(raw);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  private normalizeDateInput(raw?: string): string | null {
    if (!raw || !raw.trim()) return null;
    const parsed = new Date(raw.trim());
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid dueDate format: "${raw}"`);
    }
    return parsed.toISOString().slice(0, 10);
  }

  private toResponse(
    project: ProjectEntity,
    fallbackOwnerName?: string,
  ): ProjectResponse {
    const owner =
      project.owner?.full_name ||
      project.owner?.email ||
      fallbackOwnerName ||
      'Unassigned';
    const tasks = project.tasks ?? [];
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;

    return {
      id: project.id,
      code: project.code,
      name: project.name,
      owner,
      ownerInitials: this.getInitials(owner),
      ownerBg: this.pickBgColor(owner),
      category: project.category,
      status: project.status,
      priority: project.priority,
      progress: Number(project.progress ?? 0),
      dueDate: this.formatDueDate(project.due_date),
      completedTasks,
      totalTasks,
      description: project.description ?? '',
    };
  }

  async findAll(user: AuthUserContext): Promise<ProjectResponse[]> {
    try {
      const projectRepo = await this.lakebase.getRepository(user, ProjectEntity);
      const projects = await projectRepo
        .createQueryBuilder('project')
        .leftJoinAndSelect('project.owner', 'owner')
        .leftJoinAndSelect('project.tasks', 'task')
        .orderBy('project.created_at', 'DESC')
        .getMany();

      return projects.map((project) => this.toResponse(project));
    } catch (error) {
      this.lakebase.evictUserDataSource(user);
      throw error;
    }
  }

  async create(
    user: AuthUserContext,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    const userRepo = await this.lakebase.getRepository(user, UserEntity);
    const owner = await userRepo
      .createQueryBuilder('u')
      .where('lower(u.email) = lower(:email)', { email: user.email })
      .andWhere('u.is_active = :active', { active: true })
      .getOne();

    if (!owner) {
      throw new ForbiddenException(
        `User "${user.email}" is not registered or active in planora.users.`,
      );
    }

    const code =
      dto.code?.trim() ||
      `PL-${String(Math.floor(100 + Math.random() * 900))}`;
    const dueDate = this.normalizeDateInput(dto.dueDate);

    try {
      const projectRepo = await this.lakebase.getRepository(user, ProjectEntity);
      const memberRepo = await this.lakebase.getRepository(
        user,
        ProjectMemberEntity,
      );

      const entity = projectRepo.create({
        code,
        name: dto.name.trim(),
        owner_id: owner.id,
        category: dto.category.trim(),
        status: dto.status ?? 'In Progress',
        priority: dto.priority ?? 'High',
        progress: 0,
        due_date: dueDate,
        description: dto.description?.trim() ?? '',
      });

      const saved = await projectRepo.save(entity);

      await memberRepo
        .createQueryBuilder()
        .insert()
        .into(ProjectMemberEntity)
        .values({
          project_id: saved.id,
          user_id: owner.id,
          project_role: 'owner',
        })
        .orIgnore()
        .execute();

      return this.toResponse(saved, owner.full_name || user.email);
    } catch (error) {
      const driverError =
        error instanceof QueryFailedError
          ? (error.driverError as { code?: string } | undefined)
          : undefined;
      const pgCode = driverError?.code ?? '';

      if (pgCode === '42501') {
        throw new ForbiddenException(
          'Only Admin or Manager roles can create new projects.',
        );
      }
      if (pgCode === '23505') {
        throw new BadRequestException(
          `Project code "${code}" already exists. Try again.`,
        );
      }
      throw error;
    }
  }
}
