import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthUserContext } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { DatabricksAuthGuard } from '../auth/databricks-auth.guard';
import { LakebaseService } from '../lakebase/lakebase.service';

@Controller('health')
export class HealthController {
  constructor(private readonly lakebase: LakebaseService) {}

  @Get()
  getStatus() {
    return {
      status: 'ok',
      service: 'planora-backend',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Protected verification endpoint: proves OBO token exchange -> Lakebase
   * Postgres login -> real RLS filtering for the signed-in user.
   */
  @Get('db')
  @UseGuards(DatabricksAuthGuard)
  async getDatabaseHealth(@CurrentUser() user: AuthUserContext) {
    const identityResult = await this.lakebase.queryAsUser<{
      pg_user: string;
      app_role: string | null;
    }>(
      user,
      `
      SELECT
        current_user AS pg_user,
        (
          SELECT r.code
          FROM planora.users u
          JOIN planora.roles r ON r.id = u.role_id
          WHERE lower(u.email) = lower(current_user)
          LIMIT 1
        ) AS app_role
      `,
    );

    const projectsResult = await this.lakebase.queryAsUser<{
      code: string;
      name: string;
      status: string;
      progress: number;
    }>(
      user,
      `SELECT code, name, status, progress FROM planora.projects ORDER BY code`,
    );

    const tasksCountResult = await this.lakebase.queryAsUser<{ count: string }>(
      user,
      `SELECT COUNT(*)::text AS count FROM planora.tasks`,
    );

    return {
      status: 'connected',
      authMode: user.mode,
      pgCurrentUser: identityResult.rows[0]?.pg_user ?? null,
      appRole: identityResult.rows[0]?.app_role ?? null,
      visibleProjectsCount: projectsResult.rows.length,
      visibleProjects: projectsResult.rows,
      visibleTasksCount: Number(tasksCountResult.rows[0]?.count ?? 0),
    };
  }
}
