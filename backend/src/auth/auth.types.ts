export type AuthMode = 'local-cli' | 'databricks-apps' | 'databricks-oauth';

export interface AuthUserContext {
  /** Signed-in Databricks user email (used as Lakebase Postgres username). */
  email: string;
  /** Display name if returned by Databricks identity endpoint. */
  displayName?: string;
  /** Short-lived Databricks OAuth/OBO access token (never logged or returned to client). */
  accessToken: string;
  /** Local-dev only: direct Lakebase OAuth DB token from Lakebase UI ("Copy OAuth token"). */
  directLakebaseToken?: string;
  /** Which auth mode resolved this identity. */
  mode: AuthMode;
}

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  userContext?: AuthUserContext;
}
