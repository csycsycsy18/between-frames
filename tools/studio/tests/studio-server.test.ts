import { defaultSiteCopy } from '../../../src/content/site-copy.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { IncomingMessage, request, type OutgoingHttpHeaders } from 'node:http';
import { chmod, copyFile, mkdir, mkdtemp, open, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import fs from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { Readable } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import type { FileHandle } from 'node:fs/promises';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { z } from 'zod';
import sharp from 'sharp';
import { createMediaLibrary } from '../media/library.ts';
import { createPrivateBackup } from '../server/private-backup.ts';
import { prepareWorkspace } from '../server/workspace.ts';
import { createDraftStore, draftSchema } from '../server/draft-store.ts';
import { startStudio } from '../server/studio-server.ts';

async function fixture(t: TestContext, name = 'worktree') {
  const root = await mkdtemp(join(tmpdir(), 'studio-b1-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const worktree = join(root, name);
  const dataHome = join(root, 'private');
  const snapshot = join(worktree, 'src/content/public/site.json');
  await mkdir(join(worktree, 'src/content/public'), { recursive: true });
  await copyFile(new URL('../../../src/content/public/site.json', import.meta.url), snapshot);
  execFileSync('git', ['init', '-q', '-b', 'studio-test', worktree]);
  return { worktree, dataHome, port: 0, snapshot };
}

type Studio = Awaited<ReturnType<typeof startStudio>>;
const requestHeaders = { 'x-studio-request': '1' };

async function connect(studio: Studio) {
  const key = new URLSearchParams(new URL(studio.launchUrl).hash.slice(1)).get('studio') ?? '';
  const response = await fetch(studio.origin + '/api/session', { method: 'POST',
    headers: { ...requestHeaders, origin: studio.origin, 'x-studio-activation': key } });
  assert.equal(response.status, 200);
  const { token } = z.strictObject({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(await response.json());
  assert.equal(typeof token, 'string');
  const headers = { ...requestHeaders, 'x-studio-session': token };
  const read = async () => {
    const result = await fetch(studio.origin + '/api/draft', { headers });
    assert.equal(result.status, 200);
    return draftSchema.parse(await result.json());
  };
  const save = (expectedRevision: string, profile: unknown) => fetch(studio.origin + '/api/draft', {
    method: 'PUT',
    headers: { ...headers, 'content-type': 'application/json', origin: studio.origin },
    body: JSON.stringify({ expectedRevision, profile }),
  });
  return { token, headers, read, save };
}

test('saves and reloads a private draft with previous revision and public snapshot preserved', async (t) => {
  const options = await fixture(t);
  const before = await readFile(options.snapshot);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const initial = await client.read();
  const first = await client.save(initial.revision, { ...initial.profile, introLead: 'PRIVATE_B1_DRAFT' });
  assert.equal(first.status, 200);
  const saved = draftSchema.parse(await first.json());
  assert.notEqual(saved.revision, initial.revision);
  const second = await client.save(saved.revision, { ...saved.profile, introLead: 'PRIVATE_B1_DRAFT_V2' });
  assert.equal(second.status, 200);
  const latest = draftSchema.parse(await second.json());
  assert.deepEqual(JSON.parse(await readFile(join(studio.storageDirectory, 'draft.previous.json'), 'utf8')), saved);
  await studio.close();

  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  const next = await connect(restarted);
  assert.notEqual(next.token, client.token);
  assert.deepEqual(await next.read(), latest);
  assert.deepEqual(await readFile(options.snapshot), before);
});

test('validates loopback, Host, Origin, fetch site and session on the real HTTP listener', async (t) => {
  const studio = await startStudio(await fixture(t));
  t.after(() => studio.close());
  const client = await connect(studio);
  const nonLoopback = Object.values(networkInterfaces()).flat().find((entry) => entry?.family === 'IPv4' && !entry.internal);
  assert.ok(nonLoopback, 'A non-loopback IPv4 interface is required for this test.');
  const remoteAddress = new URL(studio.origin);
  remoteAddress.hostname = nonLoopback.address;
  await assert.rejects(fetch(remoteAddress, { signal: AbortSignal.timeout(2500) }));
  assert.match(studio.origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  const response = await fetch(studio.origin);
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes('studio-test'));
  const api = (headers: OutgoingHttpHeaders, pathname = '/api/session') => new Promise<number>((resolve, reject) => {
    const pending = request(studio.origin + pathname, { headers }, (result) => {
      result.resume();
      resolve(result.statusCode ?? 0);
    });
    pending.once('error', reject);
    pending.end();
  });
  assert.equal(await api({ ...requestHeaders, host: 'untrusted.test' }), 421);
  assert.equal(await api({ ...requestHeaders, origin: 'https://untrusted.test' }), 403);
  assert.equal(await api({ ...requestHeaders, 'sec-fetch-site': 'cross-site' }), 403);
  assert.equal(await api({}), 403);
  assert.equal(await api(requestHeaders), 401);
  const secondActivation = await fetch(studio.origin + '/api/session', { method: 'POST',
    headers: { ...requestHeaders, origin: studio.origin,
      'x-studio-activation': new URLSearchParams(new URL(studio.launchUrl).hash.slice(1)).get('studio') ?? '' } });
  assert.equal(secondActivation.status, 401);
  assert.equal(await api(client.headers), 200);
  assert.equal(await api(requestHeaders, '/api/draft'), 401);
  assert.equal(await api(client.headers, '/api/%2e%2e%2fsecret'), 404);
  const draft = await client.read();
  const denied = await fetch(studio.origin + '/api/draft', {
    method: 'PUT', headers: { ...client.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ expectedRevision: draft.revision, profile: draft.profile }),
  });
  assert.equal(denied.status, 403);
  assert.equal((await client.save(draft.revision, { ...draft.profile, filePath: '../../other' })).status, 400);
});

test('serializes saves, reports stale revisions and excludes a second workspace writer', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  await assert.rejects(startStudio(options), /already open/);
  const client = await connect(studio);
  const draft = await client.read();
  const responses = await Promise.all(['first', 'second'].map((tagline) =>
    client.save(draft.revision, { ...draft.profile, tagline }),
  ));
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
  const winner = draftSchema.parse(await responses.find((response) => response.ok)!.json());
  const conflict = z.object({ revision: z.string() }).parse(await responses.find((response) => response.status === 409)!.json());
  assert.equal(conflict.revision, winner.revision);
  assert.deepEqual(await client.read(), winner);
});

test('blocks in-checkout storage and symlinks without touching their targets', async (t) => {
  const options = await fixture(t);
  await assert.rejects(startStudio({ ...options, dataHome: join(options.worktree, 'drafts') }), /outside Git worktrees/);
  await mkdir(options.dataHome);
  const alias = options.dataHome + '-alias';
  await symlink(options.dataHome, alias);
  await assert.rejects(startStudio({ ...options, dataHome: alias }), /symbolic link/);

  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const original = await readFile(options.snapshot);
  await symlink(options.snapshot, join(studio.storageDirectory, 'draft.json'));
  assert.equal((await fetch(studio.origin + '/api/draft', { headers: client.headers })).status, 500);
  assert.deepEqual(await readFile(options.snapshot), original);
});

test('retains confirmed data after write failure and reloads after process termination', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const draft = await client.read();
  const response = await client.save(draft.revision, { ...draft.profile, tagline: 'persisted' });
  assert.equal(response.status, 200);
  const saved = draftSchema.parse(await response.json());
  await chmod(studio.storageDirectory, 0o500);
  try {
    assert.equal((await client.save(saved.revision, { ...saved.profile, tagline: 'write failed' })).status, 500);
    assert.deepEqual(await client.read(), saved);
  } finally {
    await chmod(studio.storageDirectory, 0o700);
  }
  await studio.close();

  const script = "import { startStudio } from " + JSON.stringify(new URL('../server/studio-server.ts', import.meta.url).href)
    + "; const running = await startStudio(" + JSON.stringify(options) + "); console.log(running.origin);";
  const child = spawn(process.execPath, ['--input-type=module', '-e', script]);
  const exited = once(child, 'exit');
  t.after(() => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); });
  const [ready] = await once(child.stdout, 'data');
  assert.match(String(ready), /^http:\/\/127\.0\.0\.1:\d+/);
  await writeFile(join(studio.storageDirectory, '.draft-interrupted.tmp'), '{"incomplete":', { mode: 0o600 });
  child.kill('SIGKILL');
  assert.deepEqual(await exited, [null, 'SIGKILL']);
  execFileSync('flock', ['-w', '5', options.worktree, 'true']);

  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  assert.deepEqual(await (await connect(restarted)).read(), saved);
});
test('isolates linked Git worktrees with one data home and handles a port collision', async (t) => {
  const options = await fixture(t);
  const runGit = (...args: string[]) => execFileSync('git', ['-C', options.worktree, ...args]);
  runGit('-c', 'user.name=Studio Test', '-c', 'user.email=studio-test@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-qm', 'synthetic fixture');
  const secondRoot = options.worktree + '-linked';
  runGit('worktree', 'add', '--detach', '-q', secondRoot);
  await mkdir(join(secondRoot, 'src/content/public'), { recursive: true });
  await copyFile(options.snapshot, join(secondRoot, 'src/content/public/site.json'));

  const first = await startStudio(options);
  t.after(() => first.close());
  const client = await connect(first);
  const draft = await client.read();
  assert.equal((await client.save(draft.revision, { ...draft.profile, tagline: 'isolated' })).status, 200);

  await assert.rejects(startStudio({ ...options, worktree: secondRoot, port: Number(new URL(first.origin).port) }),
    /port is already in use/);
  const second = await startStudio({ ...options, worktree: secondRoot });
  t.after(() => second.close());
  assert.notEqual(first.storageDirectory, second.storageDirectory);
  assert.deepEqual(await (await connect(second)).read(), draft);
});

test('reads the last valid backup when the primary is corrupt', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const draft = await client.read();
  const first = await client.save(draft.revision, { ...draft.profile, tagline: 'previous valid' });
  assert.equal(first.status, 200);
  const previous = draftSchema.parse(await first.json());
  assert.equal((await client.save(previous.revision, { ...previous.profile, tagline: 'newer' })).status, 200);
  await studio.close();
  await writeFile(join(studio.storageDirectory, 'draft.json'), '{"invalid":');

  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  const next = await connect(restarted);
  assert.deepEqual(await next.read(), previous);
  const recovered = await next.save(previous.revision, { ...previous.profile, tagline: 'saved after recovery' });
  assert.equal(recovered.status, 200);
  assert.equal((await next.read()).profile.tagline, 'saved after recovery');
});

test('allows one writer per canonical worktree even with different data homes', async (t) => {
  const options = await fixture(t);
  const first = await startStudio(options);
  t.after(() => first.close());
  await assert.rejects(async () => {
    const second = await startStudio({ ...options, dataHome: options.dataHome + '-alternate' });
    await second.close();
  }, /already open/);
});

test('reports the visible revision if syncing the replaced draft fails', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const draft = await client.read();

  const directory = await open(options.dataHome, 'r');
  const prototype = Object.getPrototypeOf(directory) as { sync(this: FileHandle): Promise<void> };
  const sync = prototype.sync;
  await directory.close();
  let directorySyncFailed = false;
  const fault = t.mock.method(prototype, 'sync', async function (this: FileHandle) {
    if (!directorySyncFailed && (await this.stat()).isDirectory()) {
      const stored = await readFile(join(studio.storageDirectory, 'draft.json'), 'utf8').catch(() => '');
      if (stored.includes('visible after rename')) {
        directorySyncFailed = true;
        throw new Error('Synthetic directory sync failure');
      }
    }
    return sync.call(this);
  });
  let response;
  try {
    response = await client.save(draft.revision, { ...draft.profile, tagline: 'visible after rename' });
  } finally {
    fault.mock.restore();
  }
  assert.equal(response.status, 503);
  const observed = await client.read();
  assert.equal(z.object({ revision: z.string() }).parse(await response.json()).revision, observed.revision);
  assert.equal(observed.profile.tagline, 'visible after rename');
  assert.deepEqual(JSON.parse(await readFile(join(studio.storageDirectory, 'draft.previous.json'), 'utf8')), draft);
});

test('retains a canonical worktree name ending with a space', async (t) => {
  const options = await fixture(t, 'worktree with trailing space ');
  const studio = await startStudio(options);
  t.after(() => studio.close());
  assert.equal(studio.root, options.worktree);
});

test('preserves B1 link edits after a B2 save without deleting private links', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const draft = await client.read();
  const base = { summary: '', details: '', featured: false, archived: false, placement: 'profile' };
  const publicLink = { ...base, id: 'known-link', title: 'Original', href: 'https://example.invalid/one', public: true, order: 0 };
  const privateLink = { ...base, id: 'private-link', title: 'Private', href: 'https://example.invalid/private', public: false, order: 1 };
  const initial = await fetch(studio.origin + '/api/draft', {
    method: 'PUT', headers: { ...client.headers, 'content-type': 'application/json', origin: studio.origin },
    body: JSON.stringify({ expectedRevision: draft.revision, profile: draft.profile,
      collections: { projects: [], experiences: [], links: [publicLink, privateLink] } }),
  });
  assert.equal(initial.status, 200);
  const current = await client.read();
  const changed = await client.save(current.revision, { ...current.profile,
    links: [{ label: 'Renamed', href: 'https://example.invalid/two', note: 'Legacy edit' }] });
  assert.equal(changed.status, 200);
  const saved = await client.read();
  assert.equal(saved.profile.links[0].label, 'Renamed');
  assert.equal(saved.collections?.links.find((link) => link.id === 'known-link')?.title, 'Renamed');
  assert.equal(saved.collections?.links.find((link) => link.id === 'private-link')?.public, false);
  const removed = await client.save(saved.revision, { ...saved.profile, links: [] });
  assert.equal(removed.status, 200);
  const after = await client.read();
  assert.deepEqual(after.profile.links, []);
  assert.equal(after.collections?.links.find((link) => link.id === 'known-link')?.archived, true);
});

test('serves fixed editor assets to local clients with no fetch-site header', async (t) => {
  const options = await fixture(t);
  const uiDirectory = join(options.worktree, 'synthetic-ui');
  await mkdir(uiDirectory);
  await writeFile(join(uiDirectory, 'index.html'), '<h1>Editor</h1>');
  await writeFile(join(uiDirectory, 'studio.js'), 'void 0');
  const studio = await startStudio({ ...options, uiDirectory });
  t.after(() => studio.close());
  assert.equal((await fetch(studio.origin)).status, 200);
  const script = await fetch(studio.origin + '/studio-assets/studio.js');
  assert.equal(script.status, 200);
  assert.equal(await script.text(), 'void 0');
  await rm(join(uiDirectory, 'index.html'));
  assert.equal((await fetch(studio.origin)).status, 500);
});

test('restores the recent backup as a new revision and retains the replaced draft after restart', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const before = await client.read();
  const first = await client.save(before.revision, { ...before.profile, tagline: 'Backup content' });
  const backup = draftSchema.parse(await first.json());
  const second = await client.save(backup.revision, { ...backup.profile, tagline: 'Current content' });
  const current = draftSchema.parse(await second.json());
  const status = await fetch(studio.origin + '/api/backup', { headers: client.headers });
  assert.equal(status.status, 200);
  assert.deepEqual(await status.json(), { status: 'available', revision: backup.revision });
  const restore = async (expectedRevision: string, backupRevision = backup.revision) => fetch(studio.origin + '/api/backup/restore', {
    method: 'PUT', headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/json' },
    body: JSON.stringify({ expectedRevision, backupRevision }),
  });
  assert.equal((await restore(backup.revision)).status, 409);
  assert.equal((await restore(current.revision, before.revision)).status, 409);
  await chmod(studio.storageDirectory, 0o500);
  try {
    assert.equal((await restore(current.revision)).status, 500);
    assert.deepEqual(await client.read(), current);
  } finally {
    await chmod(studio.storageDirectory, 0o700);
  }
  const restoredResponse = await restore(current.revision);
  assert.equal(restoredResponse.status, 200);
  const restored = draftSchema.parse(await restoredResponse.json());
  assert.equal(restored.profile.tagline, backup.profile.tagline);
  assert.notEqual(restored.revision, backup.revision);
  await studio.close();
  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  const after = await connect(restarted);
  assert.deepEqual(await after.read(), restored);
  const previous = await fetch(restarted.origin + '/api/backup', { headers: after.headers });
  assert.deepEqual(await previous.json(), { status: 'available', revision: current.revision });
  await writeFile(join(restarted.storageDirectory, 'draft.json'), '{"broken":');
  assert.equal((await after.read()).profile.tagline, backup.profile.tagline);
  const safety = await fetch(restarted.origin + '/api/backup', { headers: after.headers });
  assert.deepEqual(await safety.json(), { status: 'available', revision: current.revision });

  const directory = await open(options.dataHome, 'r');
  const prototype = Object.getPrototypeOf(directory) as { sync(this: FileHandle): Promise<void> };
  const sync = prototype.sync;
  await directory.close();
  let fileSyncs = 0;
  const fault = t.mock.method(prototype, 'sync', async function (this: FileHandle) {
    if ((await this.stat()).isFile() && ++fileSyncs === 2) throw new Error('Synthetic pre-rename restore failure');
    return sync.call(this);
  });
  try {
    const failed = await fetch(restarted.origin + '/api/backup/restore', {
      method: 'PUT', headers: { ...after.headers, origin: restarted.origin, 'content-type': 'application/json' },
      body: JSON.stringify({ expectedRevision: backup.revision, backupRevision: current.revision }),
    });
    assert.equal(failed.status, 500);
  } finally {
    fault.mock.restore();
  }
  await restarted.close();
  const reopened = await startStudio(options);
  t.after(() => reopened.close());
  const recovered = await connect(reopened);
  const meta = await fetch(reopened.origin + '/api/backup', { headers: recovered.headers });
  assert.deepEqual(await meta.json(), { status: 'available', revision: current.revision });

});

test('rejects a corrupt or unsafe backup without replacing the current draft', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const seed = await client.read();
  const response = await client.save(seed.revision, { ...seed.profile, tagline: 'Valid current' });
  const current = draftSchema.parse(await response.json());
  const backupPath = join(studio.storageDirectory, 'draft.previous.json');
  await writeFile(backupPath, '{"version":42}');
  const metadata = await fetch(studio.origin + '/api/backup', { headers: client.headers });
  assert.equal(metadata.status, 200);
  assert.deepEqual(await metadata.json(), { status: 'invalid' });
  const restore = () => fetch(studio.origin + '/api/backup/restore', {
    method: 'PUT', headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/json' },
    body: JSON.stringify({ expectedRevision: current.revision, backupRevision: seed.revision }),
  });
  assert.equal((await restore()).status, 422);
  await rm(backupPath);
  await symlink(options.snapshot, backupPath);
  assert.equal((await restore()).status, 422);
  assert.deepEqual(await client.read(), current);
});

test('opening the visitor site requires the current session and exact write origin', async (t) => {
  const options = await fixture(t);
  let requests = 0;
  const studio = await startStudio({ ...options, openVisitor: async () => {
    requests++;
    return 'http://127.0.0.1:4319/';
  } });
  t.after(() => studio.close());
  const client = await connect(studio);
  const url = studio.origin + '/api/visitor';
  assert.equal((await fetch(url, { method: 'POST', headers: { 'x-studio-request': '1', origin: studio.origin } })).status, 401);
  assert.equal((await fetch(url, { method: 'POST', headers: client.headers })).status, 403);
  assert.equal(requests, 0);
  const response = await fetch(url, { method: 'POST', headers: { ...client.headers, origin: studio.origin } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { url: 'http://127.0.0.1:4319/' });
  assert.equal(requests, 1);
});

test('a null embedded backup is invalid but the valid top-level draft remains readable', async (t) => {
  const studio = await startStudio(await fixture(t));
  t.after(() => studio.close());
  const client = await connect(studio);
  const draft = await client.read();
  const response = await client.save(draft.revision, { ...draft.profile, tagline: 'Live data' });
  const current = draftSchema.parse(await response.json());
  await writeFile(join(studio.storageDirectory, 'draft.json'), JSON.stringify({ ...current, rollback: null }));
  const meta = await fetch(studio.origin + '/api/backup', { headers: client.headers });
  assert.deepEqual(await meta.json(), { status: 'invalid' });
  assert.deepEqual(await client.read(), current);
});

test('media API does not list or import without local session and exact write origin', async (t) => {
  const studio = await startStudio(await fixture(t));
  t.after(() => studio.close());
  const client = await connect(studio);
  assert.equal((await fetch(studio.origin + '/api/media', { headers: { 'x-studio-request': '1' } })).status, 401);
  const endpoint = studio.origin + '/api/media/import';
  const headers = { ...client.headers, 'content-type': 'application/octet-stream' };
  assert.equal((await fetch(endpoint, { method: 'POST', headers, body: '<svg/>' })).status, 403);
  assert.equal((await fetch(endpoint, { method: 'POST', headers: { ...headers, origin: 'https://foreign.invalid' }, body: '<svg/>' })).status, 403);
  assert.equal((await fetch(endpoint, { method: 'POST', headers: { ...headers, origin: studio.origin }, body: '<svg/>' })).status, 415);
  const list = await fetch(studio.origin + '/api/media', { headers: client.headers });
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), []);
});

test('C2 preserves shared references across replacement and blocks referenced archive', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const snapshot = await readFile(options.snapshot);
  async function importPng(width: number) {
    const body = new Uint8Array(await sharp({ create: {
      width, height: 20, channels: 3, background: '#879e92',
    } }).png().toBuffer());
    const response = await fetch(studio.origin + '/api/media/import', {
      method: 'POST', headers: { ...client.headers, 'content-type': 'application/octet-stream',
        'x-studio-media-extension': 'png', origin: studio.origin }, body,
    });
    assert.equal(response.status, 200);
    return z.object({ asset: z.object({ id: z.string() }) }).parse(await response.json()).asset.id;
  }
  const id = await importPng(24);
  const replacement = await importPng(60);
  const initial = await client.read();
  const project = { id: 'p', title: 'Shared project', slug: 'shared-project',
    summary: '', details: '', order: 0, archived: true, featured: false, public: false,
    cover: { id, alt: 'Cover override' }, screenshots: [{ id }] };
  const media = { avatar: { id }, artworks: [], assets: [{ id, contentId: id, label: 'Shared', alt: 'Default', archived: false }] };
  const save = (expectedRevision: string, updated: typeof media) => fetch(studio.origin + '/api/draft', {
    method: 'PUT', headers: { ...client.headers, 'content-type': 'application/json', origin: studio.origin },
    body: JSON.stringify({ expectedRevision, profile: initial.profile,
      collections: { projects: [project], experiences: [], links: [] }, media: updated }),
  });
  const first = await save(initial.revision, media);
  assert.equal(first.status, 200);
  const saved = draftSchema.parse(await first.json());
  const archive = await save(saved.revision, { ...media, assets: [{ ...media.assets[0], archived: true }] });
  assert.equal(archive.status, 422);
  assert.deepEqual(await archive.json(), { code: 'asset-in-use' });
  assert.deepEqual(await client.read(), saved);
  const changed = await save(saved.revision, { ...media, assets: [{ ...media.assets[0], contentId: replacement }] });
  assert.equal(changed.status, 200);
  const next = draftSchema.parse(await changed.json());
  assert.deepEqual(next.collections?.projects[0].cover, project.cover);
  assert.deepEqual(next.collections?.projects[0].screenshots, project.screenshots);
  assert.equal(next.media?.avatar?.id, id);
  assert.equal(next.media?.assets[0].contentId, replacement);
  const url = studio.origin + '/api/media/' + id + '/display';
  assert.equal((await fetch(url, { headers: { 'x-studio-request': '1' } })).status, 401);
  const image = await fetch(url, { headers: client.headers });
  assert.equal(image.headers.get('content-type'), 'image/webp');
  assert.equal((await sharp(Buffer.from(await image.arrayBuffer())).metadata()).width, 60);
  assert.deepEqual(await readFile(options.snapshot), snapshot);
  await studio.close();
  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  assert.deepEqual(await (await connect(restarted)).read(), next);
});

test('C2 backup restore revalidates missing image links before a write', async (t) => {
  const studio = await startStudio(await fixture(t));
  t.after(() => studio.close());
  const client = await connect(studio);
  const png = new Uint8Array(await sharp({ create: { width: 16, height: 16, channels: 3, background: '#879e92' } }).png().toBuffer());
  const headers = { ...client.headers, 'content-type': 'application/json', origin: studio.origin };
  const upload = await fetch(studio.origin + '/api/media/import', {
    method: 'POST', headers: { ...headers, 'content-type': 'application/octet-stream' }, body: png,
  });
  const { asset } = z.object({ asset: z.object({ id: z.string() }) }).parse(await upload.json());
  const before = await client.read();
  const save = (revision: string, avatar?: { id: string }) => fetch(studio.origin + '/api/draft', {
    method: 'PUT', headers, body: JSON.stringify({ expectedRevision: revision, profile: before.profile,
      media: { assets: [], artworks: [], avatar } }),
  });
  const first = draftSchema.parse(await (await save(before.revision, { id: asset.id })).json());
  const current = draftSchema.parse(await (await save(first.revision)).json());
  await rename(join(studio.storageDirectory, 'media', asset.id), join(studio.storageDirectory, 'test-displaced-fixture'));
  const restore = await fetch(studio.origin + '/api/backup/restore', {
    method: 'PUT', headers, body: JSON.stringify({ expectedRevision: current.revision, backupRevision: first.revision }),
  });
  assert.equal(restore.status, 422);
  assert.deepEqual(await restore.json(), { code: 'missing-image' });
  assert.deepEqual(await client.read(), current);
});

test('D1 site copy saves privately, rejects unknown fields, and survives a legacy profile save', async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const initial = await client.read();
  const baseline = await readFile(options.snapshot);
  const site = { ...defaultSiteCopy, entrance: { ...defaultSiteCopy.entrance, lead: 'Synthetic D1 lead' } };
  const save = (revision: string, copy: unknown) => fetch(studio.origin + '/api/draft', {
    method: 'PUT', headers: { ...client.headers, 'content-type': 'application/json', origin: studio.origin },
    body: JSON.stringify({ expectedRevision: revision, profile: initial.profile, site: copy }),
  });
  const invalid = await save(initial.revision, { ...site, visible: { ...site.visible, unknown: false } });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await client.read(), initial);
  const savedResponse = await save(initial.revision, site);
  assert.equal(savedResponse.status, 200);
  const saved = draftSchema.parse(await savedResponse.json());
  assert.equal(saved.site?.entrance.lead, 'Synthetic D1 lead');
  assert.equal((await client.save(saved.revision, { ...initial.profile, tagline: 'Legacy update' })).status, 200);
  assert.deepEqual((await client.read()).site, site);
  assert.deepEqual(await readFile(options.snapshot), baseline);
});

test('D4 history and backup endpoints stay behind the current local session and exact write origin', async (t) => {
  const studio = await startStudio(await fixture(t));
  t.after(() => studio.close());
  const path = studio.origin + '/api/history';
  for (const route of [path, path + '/private-backup?revision=0']) {
    assert.equal((await fetch(route, { headers: requestHeaders })).status, 401);
  }
  const client = await connect(studio);
  assert.equal((await fetch(path, { headers: client.headers })).status, 200);
  const unauthorized = await fetch(path + '/compare', {
    method: 'POST', headers: { ...client.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ before: '0', after: '0' }),
  });
  assert.equal(unauthorized.status, 403);
  const download = await fetch(path + '/private-backup?revision=0', { headers: client.headers });
  assert.equal(download.status, 200);
  assert.match(download.headers.get('content-disposition') ?? '', /attachment.*\.bfs-backup/);
  const bytes = Buffer.from(await download.arrayBuffer());
  const manifest = JSON.parse(bytes.toString('utf8').split('\n')[0]);
  assert.equal(manifest.kind, 'between-frames-studio-private-backup');
  assert.equal(manifest.draft.revision, '0');
  const invalid = await fetch(path + '/private-backup/stage', { method: 'POST',
    headers: { ...client.headers, 'content-type': 'application/octet-stream', origin: studio.origin },
    body: '{"invalid":true}\n',
  });
  assert.equal(invalid.status, 422);
  const stage = path + '/private-backup/stage';
  const apply = path + '/private-backup/apply';
  function request(url: string, headers: Record<string, string>) {
    const staging = url === stage;
    return fetch(url, { method: 'POST', headers: { ...headers, 'content-type': staging ? 'application/octet-stream' : 'application/json' },
      body: staging ? bytes : JSON.stringify({ id: '77a5bbda-9bc4-4f53-95d3-f00830862ad2', expectedRevision: '0' }) });
  }
  for (const url of [stage, apply]) {
    assert.equal((await request(url, { ...requestHeaders, origin: studio.origin })).status, 401);
    assert.equal((await request(url, { ...client.headers, 'x-studio-session': 'wrong', origin: studio.origin })).status, 401);
    assert.equal((await request(url, client.headers)).status, 403);
    assert.equal((await request(url, { ...client.headers, origin: 'https://wrong.invalid' })).status, 403);
  }
  assert.equal((await client.read()).revision, '0');
  assert.ok(!(await readdir(studio.storageDirectory)).some((name) => name.startsWith('.studio-backup-')));
  const staged = await request(stage, { ...client.headers, origin: studio.origin });
  assert.equal(staged.status, 200);
  const preview = await staged.json();
  const confirmed = await fetch(apply, { method: 'POST',
    headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/json' },
    body: JSON.stringify({ id: preview.id, expectedRevision: '0' }),
  });
  assert.equal(confirmed.status, 200);
  const restored = await client.read();
  assert.notEqual(restored.revision, '0');
  assert.ok(!(await readdir(studio.storageDirectory)).some((name) => name.startsWith('.studio-backup-')));
});


test('V1 a queued history restore rechecks the pending private journal before writing', { timeout: 15_000 }, async (t) => {
  const options = await fixture(t);
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  const seed = await client.read();
  const saved = await client.save(seed.revision, { ...seed.profile, tagline: 'Pre-recovery fixture' });
  assert.equal(saved.status, 200);
  const current = draftSchema.parse(await saved.json());
  const history = studio.origin + '/api/history';
  const pack = await fetch(history + '/private-backup?revision=0', { headers: client.headers });
  assert.equal(pack.status, 200);
  const staged = await fetch(history + '/private-backup/stage', {
    method: 'POST', headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/octet-stream' },
    body: await pack.arrayBuffer(),
  });
  assert.equal(staged.status, 200);
  const { id } = await staged.json();
  const post = (path: string, payload: unknown) => fetch(history + path, { method: 'POST',
    headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  const journal = join(studio.storageDirectory, '.studio-backup-apply');
  const originalRename = fs.rename;
  function barrier() {
    let resolve = () => {};
    const promise = new Promise<void>((done) => { resolve = done; });
    return { promise, resolve };
  }
  const reached = barrier();
  const gate = barrier();
  const consumed = barrier();
  // Simulate a failed journal hand-off that already reached disk. The old draft is still current.
  const renameMock = t.mock.method(fs, 'rename', async (from: string, to: string) => {
    if (to === journal) {
      reached.resolve();
      await gate.promise;
      await originalRename(from, to);
      throw new Error('Synthetic journal hand-off failure');
    }
    return originalRename(from, to);
  });
  syncBuiltinESMExports();
  const iterator = IncomingMessage.prototype.iterator;
  const iteratorMock = t.mock.method(IncomingMessage.prototype, 'iterator', function (this: IncomingMessage,
    options?: Parameters<typeof iterator>[0]) {
    const input = iterator.call(this, options);
    if (this.url === '/api/history/restore') {
      const next = input.next.bind(input);
      input.next = async (...args) => {
        const part = await next(...args);
        if (part.done) consumed.resolve();
        return part;
      };
    }
    return input;
  });
  const apply = post('/private-backup/apply', { id, expectedRevision: current.revision });
  let queued: Promise<Response> | undefined;
  try {
    await reached.promise;
    queued = post('/restore', { revision: '0', expectedRevision: current.revision });
    await consumed.promise; // This request already passed the early HTTP check.
    await setImmediate();
    gate.resolve();
    assert.equal((await apply).status, 500);
    const rejected = await queued;
    assert.equal(rejected.status, 409);
    assert.match((await rejected.json()).error, /重启 Studio/);
    assert.equal((await client.read()).revision, current.revision);
    assert.ok(await readFile(join(journal, 'transaction.json')));
  } finally {
    gate.resolve();
    await Promise.allSettled(queued ? [apply, queued] : [apply]);
    iteratorMock.mock.restore();
    renameMock.mock.restore();
    syncBuiltinESMExports();
  }
  await studio.close();
  const restarted = await startStudio(options);
  t.after(() => restarted.close());
  assert.equal((await (await connect(restarted)).read()).revision, current.revision);
  await assert.rejects(readFile(join(journal, 'transaction.json')), { code: 'ENOENT' });
});

test('V1 restart keeps a committed private restore and both media sets when cleanup was interrupted', async (t) => {
  const options = await fixture(t);
  const workspace = await prepareWorkspace(options.worktree, options.dataHome);
  const baseline = draftSchema.shape.profile.parse(JSON.parse(await readFile(options.snapshot, 'utf8')).profile);
  const source = await mkdtemp(join(options.dataHome, 'package-source-'));
  const originMedia = createMediaLibrary(source);
  const targetMedia = createMediaLibrary(workspace.storageDirectory);
  const store = createDraftStore(workspace.storageDirectory, baseline);
  const originStore = createDraftStore(source, baseline);
  const png = (background: string) => sharp({ create: { width: 21, height: 15, channels: 3, background } }).png().toBuffer();
  const add = async (library: typeof originMedia, background: string) => (await library.import(Readable.from([await png(background)]),
    'png', new AbortController().signal)).asset;
  const existing = await add(targetMedia, '#6b8340');
  const incoming = await add(originMedia, '#534780');
  const parts = (library: typeof originMedia, id: string) => Promise.all([
    library.readOriginal(id), library.readVariant(id, 'display'), library.readVariant(id, 'full'),
  ]);
  const oldBytes = await parts(targetMedia, existing.id);
  const newBytes = await parts(originMedia, incoming.id);
  const previous = await store.save({ expectedRevision: '0', profile: { ...baseline, tagline: 'Old saved revision' } });
  assert.ok(previous.ok);
  const origin = await originStore.save({ expectedRevision: '0', profile: { ...baseline, tagline: 'Committed imported revision' },
    media: { assets: [], artworks: [], avatar: { id: incoming.id, alt: 'Synthetic inherited image' } } });
  assert.ok(origin.ok);
  const archive = await createPrivateBackup(source, originStore, originMedia).download(origin.draft.revision);
  assert.ok(archive);
  const chunks = [];
  for await (const chunk of archive.bytes) chunks.push(chunk);
  const packageFile = join(source, 'fixture.bfs-backup');
  await writeFile(packageFile, Buffer.concat(chunks));
  const url = (path: string) => JSON.stringify(new URL(path, import.meta.url).href);
  const program = `
    import fs from 'node:fs/promises';
    import { createReadStream } from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    import { join } from 'node:path';
    import { createDraftStore } from ${url('../server/draft-store.ts')};
    import { createPrivateBackup } from ${url('../server/private-backup.ts')};
    import { createMediaLibrary } from ${url('../media/library.ts')};
    const [directory, file, expected, profile] = process.argv.slice(1);
    const rename = fs.rename;
    fs.rename = (from, to) => {
      if (from === join(directory, '.studio-backup-apply')) process.kill(process.pid, 'SIGKILL');
      return rename(from, to);
    };
    syncBuiltinESMExports();
    const backup = createPrivateBackup(directory, createDraftStore(directory, JSON.parse(profile)), createMediaLibrary(directory));
    const staged = await backup.stage(createReadStream(file));
    await backup.apply(staged.id, expected);
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', program, workspace.storageDirectory, packageFile,
    previous.draft.revision, JSON.stringify(baseline)], { encoding: 'utf8', timeout: 15_000 });
  assert.equal(child.signal, 'SIGKILL', child.stderr);
  const committed = await store.read();
  assert.notEqual(committed.revision, previous.draft.revision);
  assert.equal(committed.profile.tagline, 'Committed imported revision');
  assert.equal(committed.media?.avatar?.id, incoming.id);
  assert.ok(await readFile(join(workspace.storageDirectory, '.studio-backup-apply', 'transaction.json')));
  const studio = await startStudio(options);
  t.after(() => studio.close());
  const client = await connect(studio);
  assert.deepEqual(await client.read(), draftSchema.parse(committed));
  assert.deepEqual(await parts(targetMedia, existing.id), oldBytes);
  assert.deepEqual(await parts(targetMedia, incoming.id), newBytes);
  const history = await fetch(studio.origin + '/api/history/compare', {
    method: 'POST', headers: { ...client.headers, origin: studio.origin, 'content-type': 'application/json' },
    body: JSON.stringify({ before: previous.draft.revision, after: committed.revision }),
  });
  assert.equal(history.status, 200);
  assert.ok((await history.json()).changes.some((change: { before: unknown }) => change.before === 'Old saved revision'));
  await assert.rejects(readFile(join(workspace.storageDirectory, '.studio-backup-apply', 'transaction.json')), { code: 'ENOENT' });
});
