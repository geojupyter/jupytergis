/**
 * Migration tests.
 *
 * Each document in test-fixtures/migrations/before/, whatever its schema
 * version, is migrated to the latest version and must be JSON-equal to the
 * file of the same name in test-fixtures/migrations/after/ — the same source of
 * truth as the Python migration tests. Expected files leave `schemaVersion`
 * out, so that a schema bump does not change them.
 */

import fs from 'fs';
import path from 'path';

// Stub UUID so grammar migration fixtures contain deterministic rule ids.
jest.mock('@lumino/coreutils', () => ({
  UUID: { uuid4: () => 'test-uuid' },
}));

import { migrateDocument } from '../../../schema/src/migrations';
import { SCHEMA_VERSION } from '../../../schema/src/_interface/version';

const FIXTURES_ROOT = path.resolve(
  __dirname,
  '../../../../packages/schema/test-fixtures/migrations',
);

const names = fs
  .readdirSync(path.join(FIXTURES_ROOT, 'before'))
  .filter((name) => name.endsWith('.jGIS'))
  .sort();

function readFixture(folder: string, name: string): Record<string, any> {
  return JSON.parse(
    fs.readFileSync(path.join(FIXTURES_ROOT, folder, name), 'utf8'),
  );
}

describe('document migrations', () => {
  it('has fixtures', () => {
    expect(names.length).toBeGreaterThan(0);
  });

  for (const name of names) {
    it(`migrates ${name} to the latest version`, () => {
      const { schemaVersion, ...migrated } = migrateDocument(
        readFixture('before', name),
      );

      expect(schemaVersion).toBe(SCHEMA_VERSION);
      expect(migrated).toEqual(readFixture('after', name));
    });
  }
});
