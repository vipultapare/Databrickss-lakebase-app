import { createHash } from 'node:crypto';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DataSource,
  type EntityTarget,
  type ObjectLiteral,
  type Repository,
} from 'typeorm';
import type { AuthUserContext } from '../auth/auth.types';
import { normalizeDatabricksHost } from '../common/databricks-host';
import { PLANORA_ENTITIES } from '../entities';

interface CachedDataSourceEntry {
  dataSource: DataSource;
  expiresAt: number;
  tokenHash: string;
}

interface LakebaseCredentialResponse {
  token?: string;
  expire_time?: string;
}

@Injectable()
export class LakebaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LakebaseService.name);
  private readonly userDataSources = new Map<string, CachedDataSourceEntry>();

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const pgHost = this.getConfigWithFallback('PG_HOST', 'PGHOST') ?? '';
    if (pgHost.includes('-pooler')) {
      this.logger.warn(
        'PG_HOST contains "-pooler". Use the direct Lakebase compute host (port 5432) for per-user OBO OAuth authentication.',
      );
    }
  }

  async onModuleDestroy() {
    const closures = Array.from(this.userDataSources.values()).map((entry) =>
      entry.dataSource.destroy().catch(() => undefined),
    );
    await Promise.all(closures);
    this.userDataSources.clear();
  }

  private getRequiredConfig(key: string): string {
    const val = (this.config.get<string>(key) ?? '').trim();
    if (!val) {
      throw new InternalServerErrorException(
        `Missing required environment variable: ${key}`,
      );
    }
    return val;
  }

  /**
   * Resolves a setting from our local .env name first (e.g. PG_HOST) and then
   * from the Databricks Apps Lakebase resource-injected name (e.g. PGHOST).
   */
  private getConfigWithFallback(
    key: string,
    fallbackKey: string,
    defaultValue?: string,
  ): string | undefined {
    const primary = (this.config.get<string>(key) ?? '').trim();
    if (primary) return primary;
    const fallback = (this.config.get<string>(fallbackKey) ?? '').trim();
    if (fallback) return fallback;
    return defaultValue;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Exchanges the user's Databricks OBO access token for a short-lived (60m)
   * Lakebase Postgres OAuth database credential.
   */
  private async generateDatabaseCredential(
    userOboToken: string,
  ): Promise<{ token: string; expiresAt: number }> {
    const host = normalizeDatabricksHost(
      this.getRequiredConfig('DATABRICKS_HOST'),
    );
    const endpoint = this.getRequiredConfig('LAKEBASE_ENDPOINT');

    const response = await fetch(`${host}/api/2.0/postgres/credentials`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${userOboToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        endpoint,
        ttl: 3600,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      this.logger.error(
        `Lakebase credential exchange failed (HTTP ${response.status}): ${errorText}`,
      );
      throw new InternalServerErrorException(
        `Failed to obtain Lakebase OAuth credential (HTTP ${response.status}).`,
      );
    }

    const data = (await response.json()) as LakebaseCredentialResponse;
    if (!data.token) {
      throw new InternalServerErrorException(
        'Lakebase credential API did not return a database token.',
      );
    }

    const parsedExpiry = data.expire_time ? Date.parse(data.expire_time) : NaN;
    const expiresAt = Number.isFinite(parsedExpiry)
      ? parsedExpiry
      : Date.now() + 60 * 60 * 1000;

    return { token: data.token, expiresAt };
  }

  private async createAndInitDataSource(
    username: string,
    password: string,
  ): Promise<DataSource> {
    const pgHost = this.getConfigWithFallback('PG_HOST', 'PGHOST');
    if (!pgHost) {
      throw new InternalServerErrorException(
        'Missing required environment variable: PG_HOST (or PGHOST)',
      );
    }
    const pgPort = Number(
      this.getConfigWithFallback('PG_PORT', 'PGPORT', '5432'),
    );
    const pgDatabase =
      this.getConfigWithFallback(
        'PG_DATABASE',
        'PGDATABASE',
        'databricks_postgres',
      ) ?? 'databricks_postgres';
    const pgSchema =
      (this.config.get<string>('PG_SCHEMA') ?? 'planora').trim() || 'planora';

    const dataSource = new DataSource({
      type: 'postgres',
      host: pgHost,
      port: pgPort,
      database: pgDatabase,
      schema: pgSchema,
      username,
      password,
      ssl: { rejectUnauthorized: true },
      entities: PLANORA_ENTITIES,
      synchronize: false,
      extra: {
        max: 5,
        idleTimeoutMillis: 30_000,
      },
    });

    await dataSource.initialize();
    return dataSource;
  }

  async getDataSourceForUser(user: AuthUserContext): Promise<DataSource> {
    const cacheKey = user.email.toLowerCase();
    const now = Date.now();
    const existing = this.userDataSources.get(cacheKey);

    // Local dev override: direct Lakebase OAuth token copied from Lakebase UI
    if (user.directLakebaseToken) {
      const tokenHash = this.hashToken(user.directLakebaseToken);
      if (
        existing &&
        existing.tokenHash === tokenHash &&
        existing.dataSource.isInitialized &&
        now < existing.expiresAt - 60_000
      ) {
        return existing.dataSource;
      }

      if (existing) {
        this.userDataSources.delete(cacheKey);
        void existing.dataSource.destroy().catch(() => undefined);
      }

      const dataSource = await this.createAndInitDataSource(
        user.email,
        user.directLakebaseToken,
      );

      this.userDataSources.set(cacheKey, {
        dataSource,
        expiresAt: now + 55 * 60 * 1000,
        tokenHash,
      });
      this.logger.log(`Initialized direct TypeORM DataSource for ${user.email}`);
      return dataSource;
    }

    // Reuse cached OBO DataSource until 5 minutes before token expiry
    if (
      existing &&
      existing.dataSource.isInitialized &&
      now < existing.expiresAt - 5 * 60 * 1000
    ) {
      return existing.dataSource;
    }

    if (existing) {
      this.userDataSources.delete(cacheKey);
      void existing.dataSource.destroy().catch(() => undefined);
    }

    const credential = await this.generateDatabaseCredential(user.accessToken);
    const dataSource = await this.createAndInitDataSource(
      user.email,
      credential.token,
    );

    this.userDataSources.set(cacheKey, {
      dataSource,
      expiresAt: credential.expiresAt,
      tokenHash: this.hashToken(credential.token),
    });
    this.logger.log(`Initialized OBO TypeORM DataSource for ${user.email}`);
    return dataSource;
  }

  /**
   * Returns a TypeORM Repository bound to the signed-in user's Lakebase
   * DataSource so all queries run under their PostgreSQL RLS identity.
   */
  async getRepository<T extends ObjectLiteral>(
    user: AuthUserContext,
    entity: EntityTarget<T>,
  ): Promise<Repository<T>> {
    const dataSource = await this.getDataSourceForUser(user);
    return dataSource.getRepository(entity);
  }

  evictUserDataSource(user: AuthUserContext): void {
    const cacheKey = user.email.toLowerCase();
    const cached = this.userDataSources.get(cacheKey);
    if (cached) {
      this.userDataSources.delete(cacheKey);
      void cached.dataSource.destroy().catch(() => undefined);
    }
  }

  /**
   * Executes a raw parameterized SQL query on the user's TypeORM DataSource.
   */
  async queryAsUser<T = Record<string, unknown>>(
    user: AuthUserContext,
    text: string,
    params: unknown[] = [],
  ): Promise<{ rows: T[] }> {
    const dataSource = await this.getDataSourceForUser(user);
    try {
      const rows = (await dataSource.query(text, params)) as T[];
      return { rows };
    } catch (error) {
      this.evictUserDataSource(user);
      throw error;
    }
  }
}
