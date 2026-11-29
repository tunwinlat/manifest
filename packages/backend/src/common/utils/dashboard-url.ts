/** Local Docker dashboard origin used when the operator has not configured a public URL. */
export const DEFAULT_DASHBOARD_URL = 'http://localhost:2099';

/** Emails need absolute URLs because they are read outside the dashboard. */
export function getDashboardBaseUrl(explicit?: string | null): string {
  const explicitBase = explicit?.trim().replace(/\/+$/, '');
  const configuredBase = process.env['BETTER_AUTH_URL']?.trim().replace(/\/+$/, '');
  return explicitBase || configuredBase || DEFAULT_DASHBOARD_URL;
}

export function getEmailAssetUrl(path: string, appUrl?: string | null): string {
  return `${getDashboardBaseUrl(appUrl)}/${path.replace(/^\/+/, '')}`;
}
