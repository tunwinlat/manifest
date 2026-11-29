import { readManifestVersion } from './manifest-version';

describe('readManifestVersion', () => {
  it('returns a semver-shaped string from the real manifest/package.json', () => {
    const version = readManifestVersion();
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('returns "unknown" when the package.json read fails', () => {
    jest.isolateModules(() => {
      jest.doMock('fs', () => {
        const actual = jest.requireActual<typeof import('fs')>('fs');
        return {
          ...actual,
          readFileSync: jest.fn(() => {
            throw new Error('ENOENT');
          }),
        };
      });
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('./manifest-version') as typeof import('./manifest-version');
      expect(mod.readManifestVersion()).toBe('unknown');
    });
  });

  it('returns "unknown" when the package.json lacks a string version field', () => {
    jest.isolateModules(() => {
      jest.doMock('fs', () => {
        const actual = jest.requireActual<typeof import('fs')>('fs');
        return { ...actual, readFileSync: jest.fn(() => '{"version":123}') };
      });
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('./manifest-version') as typeof import('./manifest-version');
      expect(mod.readManifestVersion()).toBe('unknown');
    });
  });
});
