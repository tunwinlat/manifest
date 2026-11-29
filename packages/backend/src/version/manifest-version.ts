import { readFileSync } from 'fs';
import { resolve } from 'path';
export const UNKNOWN_VERSION = 'unknown';

export function readManifestVersion(): string {
  try {
    const path = resolve(__dirname, '../../../manifest/package.json');
    const raw = readFileSync(path, 'utf8');
    const pkg = JSON.parse(raw) as { version?: unknown };
    if (typeof pkg.version === 'string') return pkg.version;
    return UNKNOWN_VERSION;
  } catch {
    return UNKNOWN_VERSION;
  }
}
