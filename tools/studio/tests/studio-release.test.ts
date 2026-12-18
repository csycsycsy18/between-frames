import assert from 'node:assert/strict';
import { request } from 'node:http';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { importCandidate, sameBase } from '../release/candidate.ts';
import { scanDist } from '../release/build.ts';
import { lockWorkspace } from '../server/workspace.ts';
import { servePrivatePreview } from '../release/private-preview.ts';
import { applyPublicFiles, mediaPath, pendingTransaction, recoverPublicFiles, snapshotPath, sum } from '../release/transaction.ts';

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'studio-release-test-'));
  const repository = fileURLToPath(new URL('../../../', import.meta.url));
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  const branch = 'studio-release-test';
  git('init', '-q', '-b', branch);
  git('fetch', '-q', '--no-tags', repository, 'HEAD');
  git('update-ref', 'refs/heads/' + branch, 'FETCH_HEAD');
  const binding = { root, branch, head: git('rev-parse', 'HEAD') };
  await mkdir(join(root, 'src/content/public'), { recursive: true });
  await mkdir(join(root, mediaPath), { recursive: true });
  const old = Buffer.from('previous derivative fixture');
  const next = Buffer.from('new derivative fixture');
  const before = Buffer.from('{"title":"baseline"}\n');
  const after = Buffer.from('{"title":"candidate"}\n');
  const oldPath = mediaPath + '/' + sum(old) + '.webp';
  const newPath = mediaPath + '/' + sum(next) + '.webp';
  await writeFile(join(root, oldPath), old);
  await writeFile(join(root, snapshotPath), before);
  const changes = [{ name: newPath, before: null, after: next }, { name: snapshotPath, before, after },
    { name: oldPath, before: old, after: null }];
  const verifyOriginal = async () => {
    assert.deepEqual(await readFile(join(root, snapshotPath)), before);
    assert.deepEqual(await readFile(join(root, oldPath)), old);
    await assert.rejects(readFile(join(root, newPath)), { code: 'ENOENT' });
    assert.equal(await pendingTransaction(root), undefined);
  };
  return { root, changes, before, after, verifyOriginal, oldPath, newPath, binding, git,
    close: () => rm(root, { recursive: true, force: true }) };
}

const base = { root: '/tmp/studio-fixture', branch: 'studio-fixture', head: 'a'.repeat(40),
  inputs: 'b'.repeat(64), publicFiles: 'c'.repeat(64) };

test('D3 rejects malformed, version-mismatched, traversal and corrupt candidates', () => {
  assert.throws(() => importCandidate(null), /格式/);
  assert.throws(() => importCandidate({ version: 3, base, snapshot: {}, media: {} }), /格式/);
  assert.throws(() => importCandidate({ version: 1, base, snapshot: {}, media: { '../x.webp': 'eA==' } }), /格式/);
  assert.throws(() => importCandidate({ version: 1, base, snapshot: {}, media: { ['a'.repeat(64) + '.webp']: 'eA==' } }), /摘要/);
  assert.ok(sameBase(base, { ...base }));
  for (const change of [{ branch: 'other' }, { head: '9'.repeat(40) }, { root: '/tmp/other' },
    { inputs: '1'.repeat(64) }, { publicFiles: '2'.repeat(64) }]) assert.equal(sameBase(base, { ...base, ...change }), false);
});

test('D3 refuses drift, restores after a mid-write failure and removes only withdrawn derivatives on success', async (t) => {
  const work = await fixture();
  t.after(work.close);
  const lock = await lockWorkspace(work.root);
  t.after(() => lock.close());
  const options = { lock, binding: work.binding };
  const snapshot = join(work.root, snapshotPath);
  const unrelated = join(work.root, mediaPath, 'readme.txt');
  await writeFile(unrelated, 'preserve');
  await writeFile(snapshot, 'changed outside Studio');
  await assert.rejects(applyPublicFiles(work.root, work.changes, options), /changed/);
  assert.equal(await readFile(snapshot, 'utf8'), 'changed outside Studio');
  assert.equal(await pendingTransaction(work.root), undefined);
  await writeFile(snapshot, work.before);
  await assert.rejects(applyPublicFiles(work.root, work.changes, { ...options, afterWrite(name) {
    if (name === snapshotPath) throw new Error('fixture disk failure');
  } }), /fixture disk failure/);
  await work.verifyOriginal();
  await assert.rejects(applyPublicFiles(work.root, work.changes, { ...options, async verify() {
    throw new Error('fixture post-apply build failure');
  } }), /fixture post-apply build failure/);
  await work.verifyOriginal();
  await applyPublicFiles(work.root, work.changes, options);
  assert.deepEqual(await readFile(snapshot), work.after);
  await assert.rejects(readFile(join(work.root, work.oldPath)), { code: 'ENOENT' });
  assert.equal(await readFile(unrelated, 'utf8'), 'preserve');
  assert.equal(await pendingTransaction(work.root), undefined);
});

test('D3 recovers a killed writer and detects changes made outside an interrupted transaction', async (t) => {
  const work = await fixture();
  t.after(work.close);
  const importUrl = new URL('../release/transaction.ts', import.meta.url).href;
  const workspaceUrl = new URL('../server/workspace.ts', import.meta.url).href;
  const script = `
    import { lockWorkspace } from ${JSON.stringify(workspaceUrl)};
    import { applyPublicFiles } from ${JSON.stringify(importUrl)};
    const changes = JSON.parse(process.argv[2]).map(({name, before, after}) => ({
      name, before: before === null ? null : Buffer.from(before), after: after === null ? null : Buffer.from(after),
    }));
    const lock = await lockWorkspace(process.argv[1]);
    await applyPublicFiles(process.argv[1], changes, { lock, binding: JSON.parse(process.argv[3]), afterWrite(name) {
      if (name === ${JSON.stringify(snapshotPath)}) process.kill(process.pid, 'SIGKILL');
    } });
  `;
  const input = JSON.stringify(work.changes.map(({ name, before, after }) =>
    ({ name, before: before?.toString() ?? null, after: after?.toString() ?? null })));
  const killed = spawnSync(process.execPath, ['--input-type=module', '-e', script, work.root, input, JSON.stringify(work.binding)], { encoding: 'utf8' });
  assert.equal(killed.signal, 'SIGKILL', killed.stderr);
  assert.deepEqual(await readFile(join(work.root, snapshotPath)), work.after);
  assert.ok(await pendingTransaction(work.root));
  const lock = await lockWorkspace(work.root);
  t.after(() => lock.close());
  work.git('update-ref', 'refs/heads/other', 'HEAD');
  work.git('symbolic-ref', 'HEAD', 'refs/heads/other');
  await assert.rejects(recoverPublicFiles(work.root, lock), /another Git target/);
  assert.deepEqual(await readFile(join(work.root, snapshotPath)), work.after);
  work.git('symbolic-ref', 'HEAD', 'refs/heads/' + work.binding.branch);
  await writeFile(join(work.root, snapshotPath), 'unrelated third-party change');
  await assert.rejects(recoverPublicFiles(work.root, lock), /changed outside/);
  assert.equal(await readFile(join(work.root, snapshotPath), 'utf8'), 'unrelated third-party change');
  await writeFile(join(work.root, snapshotPath), work.after);
  assert.equal(await recoverPublicFiles(work.root, lock), true);
  await work.verifyOriginal();
});

test('D3 requires a one-time session for private preview HTML and static files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-private-preview-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'dist/assets'), { recursive: true });
  await writeFile(join(root, 'dist/index.html'), '<body>synthetic preview</body>');
  await writeFile(join(root, 'dist/assets/page.js'), 'export {}');
  const preview = await servePrivatePreview(root, '0');
  t.after(preview.close);
  const url = new URL(preview.url);
  function get(path: string, headers: Record<string, string> = {}) {
    return new Promise<{ status?: number; cookie?: string; body: string }>((resolve, reject) => {
      const http = request({ hostname: '127.0.0.1', port: url.port, path, headers: { host: url.host, ...headers } }, (reply) => {
        let body = '';
        reply.setEncoding('utf8').on('data', (chunk) => { body += chunk; });
        reply.on('end', () => resolve({ status: reply.statusCode, cookie: reply.headers['set-cookie']?.[0], body }));
      });
      http.on('error', reject).end();
    });
  }
  assert.match(url.hostname, /^studio-[a-f0-9]{32}\.localhost$/u);
  assert.equal((await get('/', { host: '127.0.0.1:' + url.port })).status, 403);
  assert.equal((await get('/')).status, 401);
  assert.equal((await get('/assets/page.js')).status, 401);
  const launch = await get(url.pathname);
  assert.equal(launch.status, 200);
  assert.match(launch.cookie ?? '', /HttpOnly; SameSite=Strict; Path=\/; Max-Age=1800/);
  const cookie = launch.cookie?.split(';')[0] ?? '';
  assert.match((await get('/', { cookie })).body, /私有预览 · 0/);
  assert.equal((await get('/assets/page.js', { cookie })).status, 200);
  assert.equal((await get('/assets/page.js', { cookie, 'sec-fetch-site': 'cross-site' })).status, 401);
  assert.equal((await get(url.pathname)).status, 401);
});

test('D3 dist checks real text and image bytes, including after a controlled derivative is withdrawn', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-dist-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const media = Buffer.from('derivative fixture');
  const name = sum(media) + '.webp';
  const folder = join(root, 'dist/media/studio');
  const file = join(folder, name);
  const bundle = join(root, 'dist/assets/page.js');
  await mkdir(folder, { recursive: true });
  await mkdir(join(root, 'dist/assets'), { recursive: true });
  await writeFile(join(root, 'dist/index.html'), '<body></body>');
  await writeFile(bundle, 'export {}');
  await writeFile(file, media);
  const current = { base, media: new Map([[name, media]]), snapshot: { schemaVersion: 1 as const, profile: {
    siteTitle: '', tagline: '', introLead: '', curatorName: '', curatorRole: '', philosophy: '', dualPracticeEssay: '',
    interests: [], techStack: [], links: [],
  }, artworks: [] } };
  const markers = new Set(['D3 private draft marker']);
  await scanDist(root, current, markers, new Set());
  await writeFile(bundle, 'export const leak = "D3 private draft marker";');
  await assert.rejects(scanDist(root, current, markers, new Set()), /私有草稿/);
  await writeFile(bundle, 'export {}');
  await assert.rejects(scanDist(root, current, markers, new Set([sum(media)])), /私有源文件/);
  await assert.rejects(scanDist(root, { ...current, media: new Map() }, markers, new Set()), /未批准/);
  await rm(file);
  await scanDist(root, { ...current, media: new Map() }, markers, new Set());
});
