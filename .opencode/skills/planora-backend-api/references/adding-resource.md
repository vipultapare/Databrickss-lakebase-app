# Adding a New Backend Resource (Recipe)

Use this when building the remaining REST APIs (`tasks`, `time-logs`, `reminders`, `notifications`, `messages`, `users`) or any new entity-backed resource.

## 1. Confirm schema and RLS exist

- Check the table and columns in `db/migrations/001_schema.sql`.
- Confirm RLS policies in `db/migrations/004_rls_policies.sql` match the intended access. If a table or policy is missing, add an idempotent numbered migration in `db/migrations/` (see `planora-lakebase-sql`).
- Confirm `planora_app_user` has the needed table grants in `002_oauth_roles.sql` (or the new migration).

## 2. Entity

- Entity should already exist in `backend/src/entities/`. If not, create `backend/src/entities/<name>.entity.ts` with:
  - `@Entity({ schema: 'planora', name: '<table>' })`
  - snake_case column names for multi-word columns (`@Column({ name: 'project_id', ... })`)
  - explicit `type` on columns (`text`, `uuid`, `date`, `timestamptz`, `numeric`, `smallint`, `integer`, `boolean`)
  - `nullable: true` where the SQL column is nullable
- Export the entity from `backend/src/entities/index.ts` and add it to `PLANORA_ENTITIES`.
- Reuse shared unions from `backend/src/entities/common.types.ts` (`WorkStatus`, `PriorityLevel`, `ProjectRole`, `ReminderType`, `NotificationType`).

## 3. DTO (request validation)

- Create `backend/src/<resource>/dto/create-<resource>.dto.ts` and optionally `update-<resource>.dto.ts` using `class-validator`.
- Include `@IsOptional()` for optional fields and `@IsIn([...])` for constrained enums.
- Remember: the global `ValidationPipe` rejects unknown properties due to `forbidNonWhitelisted: true`.
- Map camelCase API fields to snake_case entity columns in the service (see `CreateProjectDto.dueDate` -> `due_date`).

## 4. Service

- `@Injectable()` service injects `LakebaseService`.
- Always accept `user: AuthUserContext` as the first argument for user-scoped operations.
- Get repositories via `await this.lakebase.getRepository(user, Entity)` or use `queryAsUser`.
- Resolve the current app user id when needed:
  ```ts
  const userRepo = await this.lakebase.getRepository(user, UserEntity);
  const appUser = await userRepo
    .createQueryBuilder('u')
    .where('lower(u.email) = lower(:email)', { email: user.email })
    .andWhere('u.is_active = :active', { active: true })
    .getOne();
  ```
- Map entities to an explicit response interface. Compute display-only fields (initials, colors, formatted dates) in code.
- Catch `QueryFailedError` and map:
  - `driverError.code === '42501'` -> `ForbiddenException` (RLS or role denial)
  - `driverError.code === '23505'` -> `BadRequestException` (unique violation)
- Be aware of DB-specific behavior:
  - `projects.progress` is maintained by trigger `trg_tasks_recalc_progress` on task insert/update/delete. Do not write progress manually from task endpoints.
  - Members can update their own assigned tasks via RLS but cannot directly update `projects`. Column-level restrictions (e.g. member may only change task `status`) belong in service logic.
  - `notifications` and `messages` are private to the current app user via RLS; inserts must set `user_id` / `sender_id` to the current app user id.
  - `time_logs` writes are restricted to `user_id = current_app_user_id()`.

## 5. Controller

```ts
@Controller('tasks')
@UseGuards(DatabricksAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUserContext) {
    return this.tasksService.findAll(user);
  }
}
```

- No `api` prefix on `@Controller(...)`: the frontend `apiFetch('/tasks')` becomes `/api/tasks`, and Vite rewrites it to `/tasks`.
- Always pass `@CurrentUser()` into service methods.

## 6. Module

- Create `backend/src/<resource>/<resource>.module.ts` with controllers/providers and import it in `AppModule`.

## 7. Frontend wiring

- Add `src/api/<resource>.ts` using `apiFetch` (no `/api` prefix in the path).
- Add types to `src/types/project.ts` if the response shape is new.
- Add thunks/reducers in `src/store/workspaceSlice.ts` (or a new slice) following `loadProjects`/`createProjectAsync`.
- Replace mock data usage in the relevant component/page only after the API path works. Keep `projectsLoading`/`projectsError`-style states.
- Load the `planora-frontend-ui` skill before touching frontend files.

## 8. Verify

1. `npm --prefix backend run build`
2. `npm run build` (frontend, repo root)
3. Start backend (`cd backend; npm run start:dev`) with a valid `.env`.
4. Smoke-test `GET /health` and the new endpoint with `Authorization: Bearer <token>` (or dev headers).
5. Confirm responses differ between a `member` and an `admin` user to prove RLS is applied.
