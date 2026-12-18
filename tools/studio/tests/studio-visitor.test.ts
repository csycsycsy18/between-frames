import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createVisitorPreview } from '../server/visitor-preview.ts';

test('a worker launch exception leaves no owned preview build directory', async (t) => {
  const temporary = await mkdtemp(join(tmpdir(), 'studio-launch-test-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const original = process.env.TMPDIR;
  process.env.TMPDIR = temporary;
  const injected = t.mock.method(childProcess, 'fork', () => { throw new Error('synthetic launch failure'); });
  syncBuiltinESMExports();
  try {
    const preview = createVisitorPreview(temporary);
    await assert.rejects(preview.open(), /synthetic launch failure/);
    await preview.close();
    assert.deepEqual(await readdir(temporary), []);
  } finally {
    injected.mock.restore();
    syncBuiltinESMExports();
    if (original === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = original;
  }
});
