import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { mediaProblem, originalArtworks, type EntranceCoverDraft } from '../content/media-content.ts';
import { validatePublicContent } from '../content/validate-public-content.ts';
import { createMediaLibrary } from '../media/library.ts';
import { contentState, exportCandidate, importCandidate, projectDraft, publishedRecords } from '../release/candidate.ts';
import { createRelease } from '../release/service.ts';
import { mediaPath, snapshotPath } from '../release/transaction.ts';
import { createDraftStore } from '../server/draft-store.ts';
import { createPrivateBackup } from '../server/private-backup.ts';
import { materializeCoverBackup, publishedCover } from '../server/cover-backup.ts';
import { startStudio } from '../server/studio-server.ts';
import { lockWorkspace } from '../server/workspace.ts';
import { execFileSync } from 'node:child_process';

test('independent cover publication, withdrawal, V1 inheritance and portable restoration from public-only media', async (t) => {
  const parent = fileURLToPath(new URL('../../../', import.meta.url));
  const temp = await mkdtemp(join(tmpdir(), 'studio-entrance-release-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = join(temp, 'site');
  const data = join(temp, 'private');
  await mkdir(join(root, 'src/content/public'), { recursive: true });
  await mkdir(data, { mode: 0o700 });
  await cp(join(parent, 'public'), join(root, 'public'), { recursive: true, filter: path => path !== join(parent, mediaPath) });
  await cp(new URL('./fixtures/public-v1.json', import.meta.url), join(root, snapshotPath));
  await symlink(join(parent, 'node_modules'), join(root, 'node_modules'), 'dir');
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { stdio: 'pipe' });
  git('init', '-q', '-b', 'cover-fixture');
  git('fetch', '-q', '--no-tags', parent, 'HEAD');
  git('update-ref', 'refs/heads/cover-fixture', 'FETCH_HEAD');
  const lock = await lockWorkspace(root);
  t.after(() => lock.close());
  const base = await contentState(root);
  const library = createMediaLibrary(data);
  const store = createDraftStore(data, base.snapshot.profile);
  const legacy = await store.read();
  const initial = await projectDraft(base, legacy, library);
  assert.equal(initial.snapshot.schemaVersion, 1);
  assert.equal(Object.hasOwn(initial.snapshot, 'entranceCover'), false);
  const original = originalArtworks(base.snapshot.artworks);
  const first = original.find(({ id }) => id === 'ai-01');
  assert.ok(first);
  const cover: EntranceCoverDraft = {
    source: { kind: 'sanctuary' }, alt: first.title, title: first.title, description: first.description, subtitle: first.subtitle,
    catalogNumber: first.catalogNumber, createdAt: first.createdAt, categoryBadge: first.categoryBadge, category: first.category,
    frameVariant: first.frameVariant, aspectRatio: first.aspectRatio, aiMeta: first.aiMeta,
  };
  assert.throws(() => publishedCover({ schemaVersion: 3 }), /版本/);
  assert.throws(() => publishedCover({}), /版本/);
  const tied = ['ai-01', 'photo-z', 'photo-a'].map((id) => ({ ...base.snapshot.artworks[0], id, order: 3 }));
  const tiedDraft = originalArtworks(tied).map((work) => ({ ...work, archived: work.id === 'ai-01' }));
  const convertedTie = await projectDraft({ ...base, snapshot: { ...base.snapshot, artworks: tied } }, {
    ...legacy, schemaVersion: 2, entranceCover: cover, media: { assets: [], artworks: tiedDraft },
  }, library);
  assert.deepEqual(convertedTie.snapshot.artworks.map(({ id }) => id), ['photo-z', 'photo-a']);
  const detached = { assets: [], artworks: [{ ...first, archived: true }] };
  assert.equal(mediaProblem(detached, [], [], new Set(), cover), 'missing-image');
  assert.equal(mediaProblem({ ...detached, artworks: [{ ...first, archived: true, legacySource: 'sanctuary' }] },
    [], [], new Set(), cover), undefined);

  const split = await store.save({ expectedRevision: legacy.revision, profile: legacy.profile, entranceCover: cover,
    media: { assets: [], artworks: original.map((work) => work.id === first.id ? { ...work, archived: true } : work) } });
  assert.ok(split.ok);
  const release = createRelease(root, lock, store.read, library, base.snapshot.artworks);
  async function prepare(revision: string) {
    const item = await release.post('prepare', { revision });
    assert.ok('id' in item && item.id);
    const payload = JSON.parse(await release.export(item.id));
    return { item, payload, candidate: importCandidate(payload) };
  }
  const promoted = await prepare(split.draft.revision);
  assert.equal(promoted.candidate.snapshot.entranceCover?.id, 'entrance-cover');
  assert.deepEqual(promoted.candidate.snapshot.artworks, base.snapshot.artworks.filter(({ id }) => id !== first.id));
  assert.equal(promoted.candidate.snapshot.artworks.length, 11);
  assert.equal(promoted.payload.version, 2);
  assert.ok(publishedRecords(promoted.candidate.snapshot).has('首页封面'));
  const upload = async (color: string) => {
    const png = await sharp({ create: { width: 100, height: 72, channels: 3, background: color } }).png().toBuffer();
    return (await library.import(Readable.from([png]), 'png', new AbortController().signal)).asset;
  };
  const red = await upload('#b15a42');
  const blue = await upload('#315d91');
  const mediaCover = (id: string): EntranceCoverDraft => ({
    ...cover, source: { kind: 'asset', id }, title: 'Synthetic entrance', alt: 'Synthetic color field',
    subtitle: '', description: '', aiMeta: undefined,
  });
  const update = async (revision: string, entranceCover: EntranceCoverDraft | null) => {
    const saved = await store.save({ expectedRevision: revision, profile: legacy.profile, entranceCover });
    assert.ok(saved.ok);
    return saved.draft;
  };
  const firstChoice = await update(split.draft.revision, mediaCover(red.id));
  const firstPackage = await prepare(firstChoice.revision);
  const replacement = await update(firstChoice.revision, mediaCover(blue.id));
  const secondPackage = await prepare(replacement.revision);
  assert.deepEqual(firstPackage.candidate.snapshot.artworks, secondPackage.candidate.snapshot.artworks);
  assert.equal(secondPackage.candidate.snapshot.entranceCover?.image.full, '/media/studio/' + blue.full.sha256 + '.webp');
  assert.ok(!secondPackage.candidate.media.has(red.display.sha256 + '.webp'));
  assert.ok(!secondPackage.candidate.media.has(blue.id + '.webp'));
  await assert.rejects(release.post('import', firstPackage.payload), /封面/);

  const moved = await store.save({ expectedRevision: replacement.revision, profile: legacy.profile, media: {
    assets: [], artworks: original.map((item, index) => ({ ...item, order: 100 - index, public: false })),
  } });
  assert.ok(moved.ok);
  assert.deepEqual((await prepare(moved.draft.revision)).candidate.snapshot.entranceCover, secondPackage.candidate.snapshot.entranceCover);
  const cleared = await update(moved.draft.revision, null);
  const empty = await prepare(cleared.revision);
  assert.equal(empty.candidate.snapshot.schemaVersion, 2);
  assert.equal(empty.candidate.snapshot.entranceCover, null);
  assert.equal(empty.candidate.media.size, 0);
  await assert.rejects(release.post('import', secondPackage.payload), /封面/);
  await assert.rejects(release.post('import', JSON.parse(exportCandidate(initial))), /封面/);

  // A new private library may inherit an independent published image without possessing its original.
  const publicOnly = structuredClone(secondPackage.candidate.snapshot);
  assert.ok(publicOnly.entranceCover);
  publicOnly.entranceCover.image.dominantTint = '#12537a';
  await writeFile(join(root, snapshotPath), JSON.stringify(publicOnly));
  await mkdir(join(root, mediaPath), { recursive: true });
  for (const [name, bytes] of secondPackage.candidate.media) await writeFile(join(root, mediaPath, name), bytes);
  const published = await contentState(root);
  const target = await mkdtemp(join(temp, 'fresh-'));
  const fresh = createDraftStore(target, legacy.profile);
  const freshLibrary = createMediaLibrary(target);
  const retained = await projectDraft(published, await fresh.read(), freshLibrary);
  assert.deepEqual(retained.snapshot.entranceCover, published.snapshot.entranceCover);
  const legacyIds = new Set(original.map(({ id }) => id));
  const sender = createPrivateBackup(target, fresh, freshLibrary, legacyIds, (draft) => materializeCoverBackup(root, freshLibrary, draft));
  const archive = await sender.download('0');
  assert.ok(archive);
  const chunks = [];
  for await (const block of archive.bytes) chunks.push(block);
  const destination = await mkdtemp(join(temp, 'receiver-'));
  const received = createDraftStore(destination, legacy.profile);
  const assets = createMediaLibrary(destination);
  const receiver = createPrivateBackup(destination, received, assets, legacyIds);
  const review = await receiver.stage(Readable.from(chunks));
  const result = await receiver.apply(review.id, '0');
  assert.ok(result.ok);
  const recreated = await projectDraft(base, result.draft, assets);
  assert.deepEqual(recreated.snapshot.entranceCover, published.snapshot.entranceCover);
  assert.deepEqual(recreated.media, secondPackage.candidate.media);
  assert.equal(validatePublicContent({ ...published.snapshot, artworks: [published.snapshot.entranceCover] }, join(root, 'public')).ok, false);
  await lock.close();
  const server = await startStudio({ worktree: root, dataHome: join(temp, 'fresh-operator'), port: 0 });
  t.after(() => server.close());
  const activation = new URLSearchParams(new URL(server.launchUrl).hash.slice(1)).get('studio') ?? '';
  const login = await fetch(server.origin + '/api/session', { method: 'POST',
    headers: { origin: server.origin, 'x-studio-request': '1', 'x-studio-activation': activation } });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  const headers = { 'x-studio-request': '1', 'x-studio-session': token };
  const publicThumb = await fetch(server.origin + '/api/workspace/entrance-cover/display', { headers });
  assert.equal(publicThumb.status, 200);
  assert.deepEqual(Buffer.from(await publicThumb.arrayBuffer()), secondPackage.candidate.media.get(blue.display.sha256 + '.webp'));
  const materialize = (origin?: string) => fetch(server.origin + '/api/workspace/entrance-cover/materialize', { method: 'POST',
    headers: { ...headers, 'content-type': 'application/json', ...(origin ? { origin } : {}) }, body: JSON.stringify({ expectedRevision: '0' }) });
  assert.equal((await materialize()).status, 403);
  const copy = await materialize(server.origin);
  assert.equal(copy.status, 200);
  const local = await copy.json();
  assert.equal(local.cover.title, published.snapshot.entranceCover?.title);
  assert.equal(local.records.length, 1);
  assert.equal(local.records[0].id, local.cover.source.id);
  assert.equal(local.records[0].full.sha256, blue.full.sha256);
  const unchanged = await (await fetch(server.origin + '/api/draft', { headers })).json();
  assert.equal(unchanged.revision, '0');
  assert.ok(!Object.hasOwn(unchanged, 'entranceCover'));
  assert.equal((await materialize(server.origin)).status, 200);
  assert.equal(local.cover.dominantTint, '#12537a');
  // A V1 ai-01 already using a real image must never be converted to the old SVG.
  await server.close();
  const { entranceCover, ...common } = publicOnly;
  assert.ok(entranceCover);
  await writeFile(join(root, snapshotPath), JSON.stringify({ ...common, schemaVersion: 1,
    artworks: [{ ...entranceCover, id: 'ai-01' }, ...publicOnly.artworks] }));
  const v1server = await startStudio({ worktree: root, dataHome: join(temp, 'v1-operator'), port: 0 });
  t.after(() => v1server.close());
  const v1key = new URLSearchParams(new URL(v1server.launchUrl).hash.slice(1)).get('studio') ?? '';
  const v1login = await fetch(v1server.origin + '/api/session', { method: 'POST',
    headers: { origin: v1server.origin, 'x-studio-request': '1', 'x-studio-activation': v1key } });
  const v1headers = { 'x-studio-request': '1', 'x-studio-session': (await v1login.json()).token };
  const view = await (await fetch(v1server.origin + '/api/workspace', { headers: v1headers })).json();
  assert.equal(view.legacyAi01.isPlaceholder, false);
  const converted = await fetch(v1server.origin + '/api/workspace/entrance-cover/materialize', { method: 'POST',
    headers: { ...v1headers, origin: v1server.origin, 'content-type': 'application/json' },
    body: JSON.stringify({ expectedRevision: '0', legacyId: 'ai-01' }) });
  assert.equal(converted.status, 200);
  const retainedImage = await converted.json();
  assert.equal(retainedImage.cover.source.kind, 'asset');
  assert.equal(retainedImage.sourceContentId, retainedImage.records[0].id);
  assert.equal(retainedImage.records[0].full.sha256, blue.full.sha256);
  assert.ok(await readFile(join(root, snapshotPath)));
});
