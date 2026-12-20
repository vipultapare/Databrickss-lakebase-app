import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import type { AuthUserContext } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { DatabricksAuthGuard } from '../auth/databricks-auth.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
@UseGuards(DatabricksAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUserContext) {
    return this.projectsService.findAll(user);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUserContext,
    @Body() dto: CreateProjectDto,
  ) {
    return this.projectsService.create(user, dto);
  }
}
