---
name: Planora Backend API
description: Use when working on the Planora NestJS backend. Covers module/controller/service structure, DTO validation, TypeORM entities, DatabricksAuthGuard and CurrentUser, per-user LakebaseService data access under RLS, and mapping Postgres errors to HTTP responses.
---

# Planora Backend API

## Structure

- Entry: `backend/src/main.ts` — enables CORS from `CORS_ORIGIN` (comma-separated), global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, listens on `PORT` (default `3000`). There is **no global route prefix** because the Vite proxy strips `/api`.
- Root module: `backend/src/app.module.ts` imports `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.local', '.env'] })`, `LakebaseModule` (global), `AuthModule` (global), `HealthModule`, `ProjectsModule`.
- Feature modules follow `backend/src/projects/`: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/*.dto.ts`. Register new modules in `AppModule`.

## Authentication and identity

- Protect controllers/routes with `@UseGuards(DatabricksAuthGuard)`.
- Read the authenticated user with `@CurrentUser() user: AuthUserContext` (`backend/src/auth/auth.types.ts`).
- Never read user emails or tokens directly from arbitrary headers, and never trust a client-supplied user id.
- `AuthUserContext` contains `email`, optional `displayName`, `accessToken`, optional `directLakebaseToken` (local dev only), and `mode`.
- Never return `accessToken` or DB tokens in responses. Keep them out of logs and error messages.

## Database access (RLS-safe)

- Inject `LakebaseService` (`backend/src/lakebase/lakebase.service.ts`, exported globally).
- Never create a new `DataSource`, `pg.Pool`, or TypeORM connection in a feature service.
- Use either:
  - `const repo = await this.lakebase.getRepository(user, SomeEntity);`
  - `await this.lakebase.queryAsUser<T>(user, 'SELECT ... WHERE x = $1', [value]);`
- Both run on the per-user DataSource whose Postgres username is the signed-in email, so RLS policies apply as `planora_app_user`.
- In `catch` blocks around DB calls, call `this.lakebase.evictUserDataSource(user)` (like `ProjectsService.findAll`) when the connection may be stale, unless handling only a known constraint error from a save.
- Raw SQL must use parameter placeholders (`$1`, `$2`) — never string interpolation of user input.

## Entities and DTOs

- 10 entities in `backend/src/entities/`, all `@Entity({ schema: 'planora', name: '...' })`, registered in `PLANORA_ENTITIES` via `backend/src/entities/index.ts`.
- TypeORM `synchronize: false` — never rely on entities to alter the schema. Add SQL migrations in `db/migrations/`.
- If adding an entity: create `*.entity.ts`, export it and add it to `PLANORA_ENTITIES`, and add the matching idempotent SQL migration.
- DTOs use `class-validator` decorators (`@IsString`, `@IsNotEmpty`, `@IsOptional`, `@IsIn([...])`, etc.). Because `forbidNonWhitelisted` is on, every accepted field must be decorated.
- Follow `CreateProjectDto`: optional fields use `@IsOptional()` and enum-like fields validate with `@IsIn([...])` values matching the DB CHECK constraints.
- Date-only inputs use `YYYY-MM-DD` strings; normalize with `new Date(value)` and `.toISOString().slice(0, 10)` (see `ProjectsService.normalizeDateInput`). Format responses in UTC like `ProjectsService.formatDueDate`.

## Service conventions

- Services map TypeORM entities to explicit response interfaces (e.g. `ProjectResponse`); do not leak entities with sensitive columns.
- Compute derived display fields (initials, avatar background color, formatted dates) in code, not in the DB.
- Use `BadRequestException`, `ForbiddenException`, `NotFoundException`, and `UnauthorizedException` from `@nestjs/common`.
- Postgres/RLS errors arrive as `QueryFailedError` (TypeORM). Inspect `(error.driverError as { code?: string }).code`:
  - `42501` (insufficient privilege / RLS violation) -> `ForbiddenException`
  - `23505` (unique violation) -> `BadRequestException`
  - See `ProjectsService.create` for the canonical mapping.
- Caller must exist and be active in `planora.users` for user-owned inserts; `ProjectsService.create` resolves the owner row by `lower(email)` and throws `ForbiddenException` if missing.
- Keep soft defaults aligned with DB defaults: project status `In Progress`, priority `Medium`, progress `0`, description `''`.

## Adding a new REST resource

Read `references/adding-resource.md` for the step-by-step recipe across DB, entities, DTOs, service, controller, module, and frontend wiring.

## Build check

- Run `npm --prefix backend run build` from the repo root (or `npm run build` inside `backend/`) after backend changes.
- There is no backend lint or test script configured.
