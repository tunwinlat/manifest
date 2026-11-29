import { scrubSecrets } from '../../common/utils/secret-scrub';

/** Keep the resolved endpoint while removing credentials from query parameters. */
export function scrubProviderUrl(raw: string): string {
  try {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (/key|token|secret|signature|credential/i.test(key)) {
        url.searchParams.set(key, '[REDACTED]');
      }
    }
    return url.toString();
  } catch {
    return scrubSecrets(raw);
  }
}
