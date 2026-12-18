import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test, type TestContext } from 'node:test';
import sharp from 'sharp';
import type { PublicContent } from '../../../src/content/types.ts';
import { originalArtworks } from '../content/media-content.ts';
import { createMediaLibrary } from '../media/library.ts';
import { createRelease } from '../release/service.ts';
import { snapshotPath, mediaPath, sum } from '../release/transaction.ts';
import { createDraftStore } from '../server/draft-store.ts';
import { lockWorkspace } from '../server/workspace.ts';

const project = fileURLToPath(new URL('../../../', import.meta.url));
const execute = promisify(execFile);

async function fixture(t: TestContext) {
  const scratch = await mkdtemp(join(tmpdir(), 'studio-v1-delivery-'));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const root = join(scratch, 'site');
  const data = join(scratch, 'private');
  await mkdir(root);
  await mkdir(data, { mode: 0o700 });
  for (const name of ['src', 'public', 'tools/studio', 'index.html', 'vite.config.ts', 'eslint.config.js', 'package.json',
    'package-lock.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.studio.json']) {
    await cp(join(project, name), join(root, name), { recursive: true, filter: path => path !== join(project, 'public/media/studio') });
  }
  const modules = join(root, 'node_modules');
  await mkdir(modules);
  for (const item of await readdir(join(project, 'node_modules'))) {
    if (!item.startsWith('.') || item === '.bin') await symlink(join(project, 'node_modules', item), join(modules, item));
  }
  await cp(new URL('./fixtures/public-v1.json', import.meta.url), join(root, snapshotPath));
  const snapshot = JSON.parse(await readFile(join(root, snapshotPath), 'utf8')) as PublicContent;
  return { scratch, root, data, snapshot };
}

test('V1 refuses stale imported project and Prompt permissions by ID at import and immediately before apply', async (t) => {
  const { scratch, root, data, snapshot } = await fixture(t);
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { stdio: 'pipe' });
  git('init', '-q', '-b', 'fixture');
  git('fetch', '-q', '--no-tags', project, 'HEAD');
  git('update-ref', 'refs/heads/fixture', 'FETCH_HEAD');

  // The release checks run real TypeScript, ESLint, Vite and dist scanning. Only the network audit is scoped out here.
  const commands = join(scratch, 'commands');
  await mkdir(commands);
  await writeFile(join(commands, 'npm'), '#!/bin/sh\n[ "$1" = audit ]\n', { mode: 0o700 });
  const path = process.env.PATH;
  process.env.PATH = commands + ':' + path;
  t.after(() => { process.env.PATH = path; });

  const lock = await lockWorkspace(root);
  t.after(() => lock.close());
  const store = createDraftStore(data, snapshot.profile);
  const release = createRelease(root, lock, store.read, createMediaLibrary(data), snapshot.artworks);
  const works = originalArtworks(snapshot.artworks);
  const art = works.find((item) => item.aiMeta);
  assert.ok(art?.aiMeta);
  art.aiMeta = { ...art.aiMeta, publicPromptVisible: true, prompt: 'ink', negativePrompt: 'fog' };
  const withoutPrompt = works.find((item) => item.id !== art.id && !item.aiMeta);
  assert.ok(withoutPrompt);
  withoutPrompt.title = 'Y';
  withoutPrompt.subtitle = '';
  withoutPrompt.description = '';
  const experience = { id: 'short-experience', title: 'Z', category: 'education' as const, summary: '', details: '',
    order: 0, featured: false, public: true, archived: false };
  const entry = { id: 'no-image-project', slug: 'no-image-project', title: 'X', summary: '', details: '',
    order: 0, featured: false, public: true, archived: false };
  async function save(expectedRevision: string) {
    const result = await release.withDraftWrite(() => store.save({ expectedRevision, profile: snapshot.profile,
      collections: { projects: [entry], experiences: [experience], links: [] }, media: { assets: [], artworks: works } }));
    assert.ok(result.ok);
    return result.draft.revision;
  }
  async function candidate(revision: string) {
    const item = await release.post('prepare', { revision });
    assert.ok('id' in item && typeof item.id === 'string');
    const bundle = JSON.parse(await release.export(item.id));
    const imported = await release.post('import', bundle);
    assert.ok('id' in imported && typeof imported.id === 'string');
    const checked = await release.post('check', { id: imported.id });
    assert.ok('passed' in checked && checked.passed, JSON.stringify(checked));
    return { id: imported.id, bundle };
  }

  let revision = await save('0');
  const oldProject = await candidate(revision);
  assert.equal(oldProject.bundle.snapshot.portfolio.projects[0].id, entry.id);
  entry.public = false;
  revision = await save(revision);
  await assert.rejects(release.post('apply', { id: oldProject.id }), /项目.*公开许可/);
  await assert.rejects(release.post('import', oldProject.bundle), /项目.*公开许可/);

  const oldPrompt = await candidate(revision);
  assert.deepEqual(oldPrompt.bundle.snapshot.portfolio.projects, []);
  assert.equal(oldPrompt.bundle.snapshot.artworks.find(({ id }: { id: string }) => id === art.id).aiMeta.prompt, 'ink');
  art.aiMeta.publicPromptVisible = false;
  revision = await save(revision);
  await assert.rejects(release.post('apply', { id: oldPrompt.id }), /Prompt.*公开许可/);
  await assert.rejects(release.post('import', oldPrompt.bundle), /Prompt.*公开许可/);

  const latest = await release.post('prepare', { revision });
  assert.ok('id' in latest && typeof latest.id === 'string');
  const clean = JSON.parse(await release.export(latest.id)).snapshot as PublicContent;
  assert.deepEqual(clean.portfolio?.projects, []);
  const ai = clean.artworks.find(({ id }) => id === art.id)?.aiMeta;
  assert.ok(ai);
  assert.equal(ai.prompt, undefined);
  assert.equal(ai.negativePrompt, undefined);

  const oldVisibility = JSON.parse(await release.export(latest.id));
  experience.public = false;
  withoutPrompt.archived = true;
  revision = await save(revision);
  await assert.rejects(release.post('import', oldVisibility), /经历.*公开许可/);
  oldVisibility.snapshot.portfolio.experiences = [];
  await assert.rejects(release.post('import', oldVisibility), /作品.*公开许可/);
  const withdrawn = await release.post('prepare', { revision });
  assert.ok('id' in withdrawn && typeof withdrawn.id === 'string');
  const fresh = JSON.parse(await release.export(withdrawn.id)).snapshot as PublicContent;
  assert.deepEqual(fresh.portfolio?.experiences, []);
  assert.ok(!fresh.artworks.some(({ id }) => id === withoutPrompt.id));
  assert.deepEqual(JSON.parse(await readFile(join(root, snapshotPath), 'utf8')), snapshot);
});

test('V1 ordinary npm build checks the snapshot and refuses unreferenced originals in fresh output', async (t) => {
  const { scratch, root, snapshot } = await fixture(t);
  const image = sharp({ create: { width: 24, height: 16, channels: 3, background: '#513872' } });
  const derivative = await image.clone().webp().toBuffer();
  const derivativeName = sum(derivative) + '.webp';
  await mkdir(join(root, mediaPath), { recursive: true });
  await writeFile(join(root, mediaPath, derivativeName), derivative);
  const work = snapshot.artworks.find((item) => item.aiMeta);
  assert.ok(work?.aiMeta);
  work.isPlaceholder = false;
  work.image = { ...work.image, display: '/media/studio/' + derivativeName, full: '/media/studio/' + derivativeName,
    srcSet: undefined, width: 24, height: 16, alt: 'Synthetic approved derivative' };
  const output = join(scratch, 'fresh-output');
  const build = () => execute('npm', ['run', 'build', '--', '--outDir', output, '--emptyOutDir'], { cwd: root, timeout: 80_000 });
  const saveSnapshot = () => writeFile(join(root, snapshotPath), JSON.stringify(snapshot));
  await saveSnapshot();
  await build();
  assert.deepEqual(await readFile(join(output, 'media/studio', derivativeName)), derivative);
  assert.deepEqual(await readFile(join(output, 'favicon.svg')), await readFile(join(root, 'public/favicon.svg')));
  assert.deepEqual(await readFile(join(output, 'icons.svg')), await readFile(join(root, 'public/icons.svg')));

  const original = await image.clone().jpeg().withExifMerge({ IFD0: { Artist: 'Synthetic original metadata' } }).toBuffer();
  // Content detection also catches an image with an innocuous filename and no page reference.
  const copied = join(root, 'public', 'upload.dat');
  await writeFile(copied, original);
  try { await assert.rejects(build(), ({ stderr }: { stderr: string }) => /未批准.*媒体/.test(stderr)); }
  finally { await rm(copied); }

  const privateHistory = join(root, 'public', 'history');
  await mkdir(privateHistory);
  await writeFile(join(privateHistory, '2737a2df-dc44-4b9a-a3a8-db849387a8c2.json'), JSON.stringify({
    revision: '2737a2df-dc44-4b9a-a3a8-db849387a8c2', reason: 'save', capturedAt: '2026-11-23T12:00:00Z',
    draft: { schemaVersion: 1, revision: '2737a2df-dc44-4b9a-a3a8-db849387a8c2',
      profile: { ...snapshot.profile, tagline: 'Synthetic private history' } },
  }));
  try { await assert.rejects(build(), ({ stderr }: { stderr: string }) => /未批准的静态文件/.test(stderr)); }
  finally { await rm(privateHistory, { recursive: true }); }

  work.aiMeta.publicPromptVisible = false;
  work.aiMeta.prompt = 'ink';
  await saveSnapshot();
  await assert.rejects(build(), ({ stderr }: { stderr: string }) => /公开快照校验失败/.test(stderr) && /aiMeta\.prompt/.test(stderr));
});
