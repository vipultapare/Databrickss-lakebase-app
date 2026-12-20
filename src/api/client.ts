export type AuthMode = 'local-cli' | 'databricks-apps' | 'databricks-oauth';

export interface DevLakebaseCredentials {
  email: string;
  token: string;
}

export interface DbHealthResponse {
  status: string;
  authMode: AuthMode;
  pgCurrentUser: string | null;
  appRole: string | null;
  visibleProjectsCount: number;
  visibleProjects: Array<{
    code: string;
    name: string;
    status: string;
    progress: number;
  }>;
  visibleTasksCount: number;
}

export interface MeResponse {
  email: string;
  displayName: string | null;
  authMode: AuthMode;
}

const DEV_AUTH_STORAGE_KEY = 'planora_dev_lakebase_auth';

export function getDevLakebaseCredentials(): DevLakebaseCredentials | null {
  try {
    const raw = localStorage.getItem(DEV_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DevLakebaseCredentials>;
    if (parsed.token && parsed.token.trim()) {
      return {
        email: (parsed.email ?? '').trim(),
        token: parsed.token.trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setDevLakebaseCredentials(creds: DevLakebaseCredentials): void {
  localStorage.setItem(
    DEV_AUTH_STORAGE_KEY,
    JSON.stringify({
      email: creds.email.trim().toLowerCase(),
      token: creds.token.trim(),
    }),
  );
}

export function clearDevLakebaseCredentials(): void {
  localStorage.removeItem(DEV_AUTH_STORAGE_KEY);
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const devCreds = getDevLakebaseCredentials();

  if (devCreds?.token) {
    headers.set('X-Dev-Lakebase-Token', devCreds.token);
    if (devCreds.email) {
      headers.set('X-Dev-Lakebase-Email', devCreds.email);
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`/api${normalizedPath}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (HTTP ${response.status})`;
    try {
      const errBody = (await response.json()) as { message?: string | string[] };
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(', ');
      } else if (errBody.message) {
        message = errBody.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchAuthMode(): Promise<{ mode: AuthMode }> {
  return apiFetch<{ mode: AuthMode }>('/auth/mode');
}

export function fetchDbHealth(): Promise<DbHealthResponse> {
  return apiFetch<DbHealthResponse>('/health/db');
}

export function fetchMe(): Promise<MeResponse> {
  return apiFetch<MeResponse>('/auth/me');
}
