import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthUserContext } from '../auth/auth.types';
import type { PriorityLevel, WorkStatus } from '../entities';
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

interface ProjectQueryRow {
  id: string;
  code: string;
  name: string;
  owner_name: string;
  category: string;
  status: WorkStatus;
  priority: PriorityLevel;
  progress: number;
  due_date: string | Date | null;
  description: string;
  total_tasks: number;
  completed_tasks: number;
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

  private mapRow(row: ProjectQueryRow): ProjectResponse {
    const owner = row.owner_name || 'Unassigned';
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      owner,
      ownerInitials: this.getInitials(owner),
      ownerBg: this.pickBgColor(owner),
      category: row.category,
      status: row.status,
      priority: row.priority,
      progress: Number(row.progress ?? 0),
      dueDate: this.formatDueDate(row.due_date),
      completedTasks: Number(row.completed_tasks ?? 0),
      totalTasks: Number(row.total_tasks ?? 0),
      description: row.description ?? '',
    };
  }

  async findAll(user: AuthUserContext): Promise<ProjectResponse[]> {
    const result = await this.lakebase.queryAsUser<ProjectQueryRow>(
      user,
      `
      SELECT
        p.id,
        p.code,
        p.name,
        COALESCE(u.full_name, u.email, 'Unassigned') AS owner_name,
        p.category,
        p.status,
        p.priority,
        p.progress,
        p.due_date,
        p.description,
        COUNT(t.id)::int AS total_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'Completed')::int AS completed_tasks
      FROM planora.projects p
      LEFT JOIN planora.users u ON u.id = p.owner_id
      LEFT JOIN planora.tasks t ON t.project_id = p.id
      GROUP BY p.id, u.full_name, u.email
      ORDER BY p.created_at DESC
      `,
    );

    return result.rows.map((row) => this.mapRow(row));
  }

  async create(
    user: AuthUserContext,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    const ownerLookup = await this.lakebase.queryAsUser<{
      id: string;
      full_name: string;
    }>(
      user,
      `
      SELECT id, full_name
      FROM planora.users
      WHERE id = planora.current_app_user_id()
      LIMIT 1
      `,
    );

    const ownerRow = ownerLookup.rows[0];
    if (!ownerRow) {
      throw new ForbiddenException(
        `User "${user.email}" is not registered or active in planora.users.`,
      );
    }

    const code =
      dto.code?.trim() ||
      `PL-${String(Math.floor(100 + Math.random() * 900))}`;
    const dueDate = this.normalizeDateInput(dto.dueDate);
    const status = dto.status ?? 'In Progress';
    const priority = dto.priority ?? 'High';
    const description = dto.description?.trim() ?? '';

    try {
      const insertResult = await this.lakebase.queryAsUser<ProjectQueryRow>(
        user,
        `
        INSERT INTO planora.projects (
          code,
          name,
          owner_id,
          category,
          status,
          priority,
          progress,
          due_date,
          description
        )
        VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8)
        RETURNING
          id,
          code,
          name,
          $9::text AS owner_name,
          category,
          status,
          priority,
          progress,
          due_date,
          description,
          0::int AS total_tasks,
          0::int AS completed_tasks
        `,
        [
          code,
          dto.name.trim(),
          ownerRow.id,
          dto.category.trim(),
          status,
          priority,
          dueDate,
          description,
          ownerRow.full_name || user.email,
        ],
      );

      const created = insertResult.rows[0];

      // Ensure owner is also recorded in project_members
      await this.lakebase.queryAsUser(
        user,
        `
        INSERT INTO planora.project_members (project_id, user_id, project_role)
        VALUES ($1, $2, 'owner')
        ON CONFLICT (project_id, user_id) DO NOTHING
        `,
        [created.id, ownerRow.id],
      );

      return this.mapRow(created);
    } catch (error) {
      const pgCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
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
