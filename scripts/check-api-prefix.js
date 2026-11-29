const { readFileSync } = require('node:fs');

const shared = readFileSync('packages/shared/src/api-key.ts', 'utf8');
const backend = readFileSync('packages/backend/src/common/constants/api-key.constants.ts', 'utf8');
const sharedPrefix = /API_KEY_PREFIX\s*=\s*['"]([^'"]+)['"]/.exec(shared)?.[1];
const usesSharedPrefix = /export\s*\{\s*API_KEY_PREFIX\s*\}\s*from\s*['"]manifest-shared['"]/.test(
  backend,
);

if (!sharedPrefix || !usesSharedPrefix) {
  console.error('The backend must re-export API_KEY_PREFIX from manifest-shared.');
  process.exit(1);
}

console.log(`OK: backend uses the shared API_KEY_PREFIX="${sharedPrefix}"`);
