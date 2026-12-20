import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { normalizeDatabricksHost } from '../common/databricks-host';
import type { AuthMode, AuthUserContext, AuthenticatedRequest } from './auth.types';

const execFileAsync = promisify(execFile);

interface CachedIdentity {
  email: string;
  displayName?: string;
  expiresAt: number;
}

interface ScimMeResponse {
  userName?: string;
  displayName?: string;
  emails?: Array<{ value: string; primary?: boolean }>;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly identityCache = new Map<string, CachedIdentity>();
  private cliTokenCache: { token: string; expiresAt: number } | null = null;

  constructor(private readonly config: ConfigService) {}

  getAuthMode(): AuthMode {
    const raw = (this.config.get<string>('AUTH_MODE') ?? 'local-cli').trim();
    if (raw === 'databricks-apps' || raw === 'databricks-oauth' || raw === 'local-cli') {
      return raw;
    }
    this.logger.warn(`Unknown AUTH_MODE "${raw}", defaulting to "local-cli".`);
    return 'local-cli';
  }

  private getDatabricksHost(): string {
    const host = normalizeDatabricksHost(
      this.config.get<string>('DATABRICKS_HOST'),
    );
    if (!host) {
      throw new UnauthorizedException('DATABRICKS_HOST is not configured on the backend.');
    }
    return host;
  }

  private getHeader(req: AuthenticatedRequest, name: string): string | undefined {
    const raw = req.headers[name.toLowerCase()];
    if (Array.isArray(raw)) return raw[0]?.trim();
    return raw?.trim();
  }

  private extractBearerToken(req: AuthenticatedRequest): string | undefined {
    const authHeader = this.getHeader(req, 'authorization');
    if (!authHeader) return undefined;
    const [scheme, token] = authHeader.split(/\s+/);
    if (scheme?.toLowerCase() === 'bearer' && token) {
      return token.trim();
    }
    return undefined;
  }

  async resolveUserContext(req: AuthenticatedRequest): Promise<AuthUserContext> {
    const mode = this.getAuthMode();

    if (mode === 'databricks-apps') {
      const accessToken =
        this.getHeader(req, 'x-forwarded-access-token') ?? this.extractBearerToken(req);
      const email = this.getHeader(req, 'x-forwarded-email');

      if (!accessToken || !email) {
        throw new UnauthorizedException(
          'Missing Databricks Apps forwarded OBO headers (X-Forwarded-Access-Token / X-Forwarded-Email).',
        );
      }

      return {
        email: email.toLowerCase(),
        displayName: this.getHeader(req, 'x-forwarded-preferred-username'),
        accessToken,
        mode,
      };
    }

    if (mode === 'databricks-oauth') {
      const accessToken = this.extractBearerToken(req);
      if (!accessToken) {
        throw new UnauthorizedException(
          'Missing Authorization Bearer token. Complete Databricks SSO login first.',
        );
      }
      const identity = await this.resolveIdentityFromToken(accessToken);
      return {
        email: identity.email,
        displayName: identity.displayName,
        accessToken,
        mode,
      };
    }

    // local-cli mode (Databricks Free Edition / localhost OBO testing)
    const devLakebaseToken = this.getHeader(req, 'x-dev-lakebase-token');
    const devLakebaseEmail = this.getHeader(req, 'x-dev-lakebase-email');

    if (devLakebaseToken) {
      const resolvedEmail =
        devLakebaseEmail?.toLowerCase() ||
        this.extractEmailFromJwt(devLakebaseToken);

      if (!resolvedEmail) {
        throw new UnauthorizedException(
          'Provide X-Dev-Lakebase-Email alongside X-Dev-Lakebase-Token.',
        );
      }

      return {
        email: resolvedEmail,
        accessToken: '',
        directLakebaseToken: devLakebaseToken,
        mode: 'local-cli',
      };
    }

    const bearerToken = this.extractBearerToken(req);
    const accessToken = bearerToken ?? (await this.getDatabricksCliToken());
    const identity = await this.resolveIdentityFromToken(accessToken);

    return {
      email: identity.email,
      displayName: identity.displayName,
      accessToken,
      mode: 'local-cli',
    };
  }

  private extractEmailFromJwt(token: string): string | undefined {
    const parts = token.split('.');
    if (parts.length !== 3) return undefined;
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson) as { email?: string; sub?: string };
      const candidate = payload.email ?? payload.sub;
      if (candidate && candidate.includes('@')) {
        return candidate.trim().toLowerCase();
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  private async getDatabricksCliToken(): Promise<string> {
    const now = Date.now();
    if (this.cliTokenCache && now < this.cliTokenCache.expiresAt - 5 * 60 * 1000) {
      return this.cliTokenCache.token;
    }

    const host = this.getDatabricksHost();
    const profile = (this.config.get<string>('DATABRICKS_CLI_PROFILE') ?? '').trim();
    const args = profile
      ? ['auth', 'token', '--profile', profile]
      : ['auth', 'token', '--host', host];

    try {
      const { stdout } = await execFileAsync('databricks', args, { timeout: 15_000 });
      const parsed = JSON.parse(stdout) as { access_token?: string; expiry?: string };
      if (!parsed.access_token) {
        throw new Error('CLI output did not include access_token.');
      }

      const parsedExpiry = parsed.expiry ? Date.parse(parsed.expiry) : NaN;
      const expiresAt = Number.isFinite(parsedExpiry)
        ? parsedExpiry
        : now + 50 * 60 * 1000;

      this.cliTokenCache = { token: parsed.access_token, expiresAt };
      return parsed.access_token;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to retrieve token from Databricks CLI: ${message}`);
      throw new UnauthorizedException(
        'Could not obtain a local Databricks OAuth token. Run `databricks auth login --host <DATABRICKS_HOST>` or send an Authorization: Bearer <token> header.',
      );
    }
  }

  private async resolveIdentityFromToken(
    accessToken: string,
  ): Promise<{ email: string; displayName?: string }> {
    const now = Date.now();
    const cached = this.identityCache.get(accessToken);
    if (cached && now < cached.expiresAt) {
      return { email: cached.email, displayName: cached.displayName };
    }

    const host = this.getDatabricksHost();
    const fallbackEmail = (this.config.get<string>('LOCAL_DEV_USER_EMAIL') ?? '').trim();

    try {
      const response = await fetch(`${host}/api/2.0/preview/scim/v2/Me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        if (fallbackEmail) {
          this.logger.warn(
            `SCIM /Me returned ${response.status}; using LOCAL_DEV_USER_EMAIL fallback.`,
          );
          return { email: fallbackEmail.toLowerCase() };
        }
        throw new UnauthorizedException(
          `Databricks token validation failed (SCIM /Me HTTP ${response.status}).`,
        );
      }

      const data = (await response.json()) as ScimMeResponse;
      const primaryEmail =
        data.emails?.find((e) => e.primary)?.value ??
        data.emails?.[0]?.value ??
        data.userName ??
        fallbackEmail;

      if (!primaryEmail) {
        throw new UnauthorizedException(
          'Could not determine user email from Databricks token.',
        );
      }

      const normalized = {
        email: primaryEmail.toLowerCase(),
        displayName: data.displayName,
      };

      this.identityCache.set(accessToken, {
        ...normalized,
        expiresAt: now + 30 * 60 * 1000,
      });

      return normalized;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      if (fallbackEmail) {
        this.logger.warn('SCIM /Me unreachable; using LOCAL_DEV_USER_EMAIL fallback.');
        return { email: fallbackEmail.toLowerCase() };
      }
      throw new UnauthorizedException('Failed to verify Databricks user identity.');
    }
  }
}
