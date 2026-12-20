/**
 * Databricks Apps injects DATABRICKS_HOST as a bare hostname
 * (for example `dbc-1234.cloud.databricks.com`), while local `.env` files
 * usually contain `https://...`. `fetch()` only accepts absolute URLs, so
 * normalize both forms to an absolute URL without a trailing slash.
 */
export function normalizeDatabricksHost(
  rawHost: string | undefined | null,
): string {
  const trimmed = (rawHost ?? '').trim();
  if (!trimmed) return '';

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  return withScheme.replace(/\/+$/, '');
}
