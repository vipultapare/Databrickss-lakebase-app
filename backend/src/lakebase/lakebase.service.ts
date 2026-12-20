import { createHash } from 'node:crypto';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import type { AuthUserContext } from '../auth/auth.types';

interface CachedPoolEntry {
  pool: Pool;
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
  private readonly userPools = new Map<string, CachedPoolEntry>();

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const pgHost = (this.config.get<string>('PG_HOST') ?? '').trim();
    if (pgHost.includes('-pooler')) {
      this.logger.warn(
        'PG_HOST contains "-pooler". Use the direct Lakebase compute host (port 5432) for per-user OBO OAuth authentication.',
      );
    }
  }

  async onModuleDestroy() {
    const closures = Array.from(this.userPools.values()).map((entry) =>
      entry.pool.end().catch(() => undefined),
    );
    await Promise.all(closures);
    this.userPools.clear();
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
   * Exchanges the user's Databricks OBO access token for a short-lived (60m)
   * Lakebase Postgres OAuth database credential.
   */
  private async generateDatabaseCredential(
    userOboToken: string,
  ): Promise<{ token: string; expiresAt: number }> {
    const host = this.getRequiredConfig('DATABRICKS_HOST').replace(/\/+$/, '');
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

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async getPoolForUser(user: AuthUserContext): Promise<Pool> {
    const cacheKey = user.email.toLowerCase();
    const now = Date.now();
    const existing = this.userPools.get(cacheKey);

    const pgHost = this.getRequiredConfig('PG_HOST');
    const pgPort = Number(this.config.get<string>('PG_PORT') ?? 5432);
    const pgDatabase = this.config.get<string>('PG_DATABASE') ?? 'databricks_postgres';

    // Local dev override: direct Lakebase OAuth token copied from Lakebase UI
    if (user.directLakebaseToken) {
      const tokenHash = this.hashToken(user.directLakebaseToken);
      if (
        existing &&
        existing.tokenHash === tokenHash &&
        now < existing.expiresAt - 60_000
      ) {
        return existing.pool;
      }

      if (existing) {
        this.userPools.delete(cacheKey);
        void existing.pool.end().catch(() => undefined);
      }

      const pool = new Pool({
        host: pgHost,
        port: pgPort,
        database: pgDatabase,
        user: user.email,
        password: user.directLakebaseToken,
        ssl: { rejectUnauthorized: true },
        max: 5,
        idleTimeoutMillis: 30_000,
      });

      this.userPools.set(cacheKey, {
        pool,
        expiresAt: now + 55 * 60 * 1000,
        tokenHash,
      });
      this.logger.log(`Created direct Lakebase pool for ${user.email}`);
      return pool;
    }

    // Reuse cached OBO pool until 5 minutes before token expiry
    if (existing && now < existing.expiresAt - 5 * 60 * 1000) {
      return existing.pool;
    }

    if (existing) {
      this.userPools.delete(cacheKey);
      void existing.pool.end().catch(() => undefined);
    }

    const credential = await this.generateDatabaseCredential(user.accessToken);

    const pool = new Pool({
      host: pgHost,
      port: pgPort,
      database: pgDatabase,
      user: user.email,
      password: credential.token,
      ssl: { rejectUnauthorized: true },
      max: 5,
      idleTimeoutMillis: 30_000,
    });

    this.userPools.set(cacheKey, {
      pool,
      expiresAt: credential.expiresAt,
      tokenHash: this.hashToken(credential.token),
    });
    this.logger.log(`Created OBO Lakebase pool for ${user.email}`);
    return pool;
  }

  /**
   * Executes a parameterized SQL query directly under the signed-in user's
   * Lakebase Postgres OAuth identity so Row-Level Security (RLS) is enforced.
   */
  async queryAsUser<T extends QueryResultRow = QueryResultRow>(
    user: AuthUserContext,
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    const pool = await this.getPoolForUser(user);
    try {
      return await pool.query<T>(text, params);
    } catch (error) {
      // Evict pool on failure so expired or invalid tokens are not reused
      const cacheKey = user.email.toLowerCase();
      const cached = this.userPools.get(cacheKey);
      if (cached && cached.pool === pool) {
        this.userPools.delete(cacheKey);
        void pool.end().catch(() => undefined);
      }
      throw error;
    }
  }
}
