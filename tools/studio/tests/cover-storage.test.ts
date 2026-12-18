import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test, type TestContext } from 'node:test';
import sharp from 'sharp';
import { CURATOR_PROFILE as profile } from '../../../src/data/profile.ts';
import { defaultSiteCopy } from '../../../src/content/site-copy.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { originalArtworks, type EntranceCoverDraft } from '../content/media-content.ts';
import { createMediaLibrary } from '../media/library.ts';
import { projectDraft } from '../release/candidate.ts';
import { encodeManifest } from '../server/backup-archive.ts';
import { createDraftStore, draftSchema, saveDraftSchema } from '../server/draft-store.ts';
import { createPrivateBackup } from '../server/private-backup.ts';

const cover: EntranceCoverDraft = {
  title: 'Fixture cover', subtitle: '', description: '', catalogNumber: '', categoryBadge: '',
  createdAt: '', category: 'photography', frameVariant: 'hero-museum', aspectRatio: '3:2',
  alt: 'Fixture image', source: { kind: 'sanctuary' },
};

function publicWork(id: string, fields: Partial<ArtworkItem> = {}): ArtworkItem {
  return { id, title: id, subtitle: '', description: '', catalogNumber: '', categoryBadge: '', createdAt: '',
    category: 'photography', frameVariant: 'hero-museum', aspectRatio: '3:2', isPlaceholder: true,
    image: { display: '/fixture.svg', full: '/fixture.svg', width: 3, height: 2, dominantTint: '#444444' }, ...fields };
}

async function workspace(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'studio-cover-storage-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const media = createMediaLibrary(root);
  const store = createDraftStore(root, profile);
  return { root, media, store, backup: createPrivateBackup(root, store, media) };
}

function upload(buffer: Buffer) { return Readable.from([buffer]); }

async function collect(archive: Awaited<ReturnType<ReturnType<typeof createPrivateBackup>['download']>>) {
  assert.ok(archive);
  const chunks: Buffer[] = [];
  for await (const chunk of archive.bytes) chunks.push(chunk);
  const bytes = Buffer.concat(chunks);
  assert.equal(bytes.length, archive.length);
  return bytes;
}

const frozenV1 = () => readFile(new URL('./fixtures/private-backup-v1.bfs-backup', import.meta.url));

test('saves explicit cover states, retains them on legacy saves and restores exact history', async (t) => {
  const { root, store } = await workspace(t);
  assert.equal(saveDraftSchema.safeParse({ expectedRevision: '0', profile, entranceCover: cover }).success, true);
  const first = await store.save({ expectedRevision: '0', profile, entranceCover: cover });
  assert.ok(first.ok);
  assert.equal(first.draft.schemaVersion, 2);
  const second = await store.save({ expectedRevision: first.draft.revision, profile });
  assert.ok(second.ok);
  assert.deepEqual(second.draft.entranceCover, cover);
  const cleared = await store.save({ expectedRevision: second.draft.revision, profile, entranceCover: null });
  assert.ok(cleared.ok);
  const kept = await store.save({ expectedRevision: cleared.draft.revision, profile });
  assert.ok(kept.ok);
  const reopened = createDraftStore(root, profile);
  assert.equal((await reopened.read()).entranceCover, null);
  assert.deepEqual(await reopened.compare(first.draft.revision, kept.draft.revision),
    [{ path: '首页封面', before: cover, after: null }]);
  const restored = await reopened.restoreRevision(kept.draft.revision, first.draft.revision);
  assert.ok(restored.ok);
  assert.deepEqual(restored.draft.entranceCover, cover);
  const legacy = await reopened.restoreRevision(restored.draft.revision, '0');
  assert.ok(legacy.ok);
  assert.equal(legacy.draft.schemaVersion, 1);
  assert.equal(Object.hasOwn(legacy.draft, 'entranceCover'), false);
});

test('requires matching draft and archive versions and authenticates the decoded wire draft first', async (t) => {
  const { backup } = await workspace(t);
  const base = { revision: '0', profile };
  assert.equal(draftSchema.safeParse({ ...base, schemaVersion: 2, entranceCover: null }).success, true);
  for (const draft of [{ ...base, schemaVersion: 1, entranceCover: null }, { ...base, schemaVersion: 2 }]) {
    assert.equal(draftSchema.safeParse(draft).success, false);
  }
  const explicit = encodeManifest({ ...base, schemaVersion: 2, entranceCover: cover }, []);
  assert.equal(explicit.manifest.version, 2);
  const legacy = encodeManifest({ ...base, schemaVersion: 1 }, []);
  assert.equal(legacy.manifest.version, 1);
  for (const manifest of [{ ...legacy.manifest, version: 2 }, { ...explicit.manifest, version: 1 }]) {
    await assert.rejects(backup.stage(upload(Buffer.from(JSON.stringify(manifest) + '\n'))), /版本/);
  }
  const raw = { ...explicit.manifest.draft, entranceCover: { ...cover, title: '  Fixture cover  ' } };
  const pack = (digest: string) => upload(Buffer.from(JSON.stringify({
    ...explicit.manifest, draft: raw, draftSha256: digest,
  }) + '\n'));
  await assert.rejects(backup.stage(pack(explicit.manifest.draftSha256)), /摘要/);
  const preview = await backup.stage(pack(createHash('sha256').update(JSON.stringify(raw)).digest('hex')));
  assert.ok(preview.changes.some((row) => row.path === '首页封面'));
  const restored = await backup.apply(preview.id, preview.expectedRevision);
  assert.ok(restored.ok);
  assert.deepEqual(restored.draft.entranceCover, cover);
});

for (const target of [undefined, null, cover]) {
  test('frozen V1 archive preserves target cover in preview and apply: ' + String(target?.title ?? target), async (t) => {
    const { root, store, media } = await workspace(t);
    const backup = createPrivateBackup(root, store, media, undefined, undefined, async () => ({
      artworks: [publicWork('ai-01', { featuredInEntrance: true })], entranceCover: publicWork('entrance-cover', { title: 'Published cover' }),
    }));
    if (target !== undefined) assert.ok((await store.save({ expectedRevision: '0', profile, entranceCover: target })).ok);
    const before = await store.read();
    const preview = await backup.stage(upload(await frozenV1()));
    const coverLabel = target === undefined ? 'Published cover' : target?.title ?? '无封面';
    assert.deepEqual(preview.beforeSite, { coverLabel, artworkCount: 1, includesAi01: true });
    assert.deepEqual(preview.afterSite, preview.beforeSite);
    assert.ok(preview.changes.some((row) => row.path === '个人资料 / tagline'));
    assert.ok(!preview.changes.some((row) => row.path.startsWith('首页封面')));
    const result = await backup.apply(preview.id, before.revision);
    assert.ok(result.ok);
    assert.deepEqual(result.draft.entranceCover, target);
    assert.equal(result.draft.schemaVersion, target === undefined ? 1 : 2);
    assert.deepEqual(await store.compare(before.revision, result.draft.revision), preview.changes);
  });
}

test('rejects an archive whose only media reference is a missing cover asset', async (t) => {
  const { backup } = await workspace(t);
  const { header } = encodeManifest({ schemaVersion: 2, revision: '0', profile,
    entranceCover: { ...cover, source: { kind: 'asset', id: 'a'.repeat(64) } } }, []);
  await assert.rejects(backup.stage(upload(header)), /素材引用/);
});

test('materializes inherited media on export and restores exact image bytes without changing the source draft', async (t) => {
  const source = await workspace(t);
  const donor = await workspace(t);
  const target = await workspace(t);
  const original = await sharp({ create: { width: 12, height: 8, channels: 3, background: '#173961' } }).png().toBuffer();
  const { asset } = await donor.media.import(upload(original), 'png', new AbortController().signal);
  const portable: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: asset.id } };
  const exporter = createPrivateBackup(source.root, source.store, source.media, new Set(), async (draft) => ({
    draft: { ...draft, schemaVersion: 2, entranceCover: portable },
    extraMedia: [{ record: asset, read: (part) => part === 'original'
      ? donor.media.readOriginal(asset.id) : donor.media.readVariant(asset.id, part) }],
  }));
  const file = await collect(await exporter.download('0'));
  const preview = await target.backup.stage(upload(file));
  assert.equal(preview.totalAssets, 1);
  assert.equal(preview.addedAssets, 1);
  const restored = await target.backup.apply(preview.id, preview.expectedRevision);
  assert.ok(restored.ok);
  assert.deepEqual(restored.draft.entranceCover, portable);
  assert.deepEqual(await target.media.readOriginal(asset.id), original);
  for (const part of ['display', 'full'] as const) {
    assert.deepEqual(await target.media.readVariant(asset.id, part), await donor.media.readVariant(asset.id, part));
  }
  assert.equal((await source.store.read()).schemaVersion, 1);
  assert.deepEqual(await source.media.list(), []);
});

async function importFixtureImage(media: ReturnType<typeof createMediaLibrary>, background: string) {
  const bytes = await sharp({ create: { width: 5, height: 6, channels: 3, background } }).png().toBuffer();
  const { asset } = await media.import(upload(bytes), 'png', new AbortController().signal);
  return { id: asset.id, bytes };
}

function binding(id: string, contentId: string, archived = false) {
  return { id, contentId, label: 'Fixture image', alt: '', archived };
}

test('restoring V1 without media preserves the physical cover image and leaves the gallery inherited', async (t) => {
  const { media, store, backup } = await workspace(t);
  const stable = await importFixtureImage(media, '#af1037');
  const image = await importFixtureImage(media, '#2403ff');
  const entranceCover: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: stable.id } };
  const saved = await store.save({ expectedRevision: '0', profile, entranceCover,
    media: { assets: [binding(stable.id, image.id)], artworks: [] } });
  assert.ok(saved.ok);
  const preview = await backup.stage(upload(await frozenV1()));
  const result = await backup.apply(preview.id, saved.draft.revision);
  assert.ok(result.ok);
  const restored = await store.read();
  assert.equal(Object.hasOwn(restored, 'media'), false);
  assert.deepEqual(restored.entranceCover, { ...cover, source: { kind: 'asset', id: image.id } });
  assert.deepEqual(await media.readOriginal(image.id), image.bytes);
  assert.ok(preview.changes.some((row) => row.path === '首页封面 / source / id' && row.before === stable.id && row.after === image.id));
  assert.deepEqual(await store.compare(saved.draft.revision, result.draft.revision), preview.changes);
});

for (const scenario of ['unchanged', 'replaced', 'archived', 'alternative', 'conflict'] as const) {
  test('V1 media overrides and the target cover image: ' + scenario, async (t) => {
    const { media, store, backup, root } = await workspace(t);
    const stable = await importFixtureImage(media, '#af1037');
    const image = await importFixtureImage(media, '#2403ff');
    const other = await importFixtureImage(media, '#15ba78');
    const incomingAssets = [binding(stable.id, scenario === 'replaced' ? other.id : image.id,
      scenario === 'archived' || scenario === 'conflict' || scenario === 'alternative')];
    if (scenario === 'conflict' || scenario === 'alternative') incomingAssets.push(binding(image.id, other.id));
    if (scenario === 'alternative') incomingAssets.push(binding(other.id, image.id));
    const incomingMedia = { assets: incomingAssets, artworks: [] };
    const incoming = await store.save({ expectedRevision: '0', profile, media: incomingMedia });
    assert.ok(incoming.ok);
    const file = await collect(await backup.download(incoming.draft.revision));
    const entranceCover: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: stable.id } };
    const before = await store.save({ expectedRevision: incoming.draft.revision, profile, entranceCover,
      media: { assets: [binding(stable.id, image.id)], artworks: [] } });
    assert.ok(before.ok);

    if (scenario === 'conflict') {
      await assert.rejects(backup.stage(upload(file)), { status: 409, message: /首页封面/ });
      assert.deepEqual(await store.read(), before.draft);
      assert.equal((await readdir(root)).some((name) => name.startsWith('.studio-backup-import-')), false);
      return;
    }
    const preview = await backup.stage(upload(file));
    assert.equal((await store.read()).revision, before.draft.revision);
    const result = await backup.apply(preview.id, preview.expectedRevision);
    assert.ok(result.ok);
    assert.deepEqual(result.draft.media, incomingMedia);
    const source = result.draft.entranceCover?.source;
    assert.ok(source?.kind === 'asset');
    const expectedId = scenario === 'unchanged' ? stable.id : scenario === 'alternative' ? other.id : image.id;
    assert.deepEqual(result.draft.entranceCover, { ...cover, source: { kind: 'asset', id: expectedId } });
    const selected = result.draft.media.assets.find((asset) => asset.id === source.id);
    assert.ok(!selected?.archived);
    assert.deepEqual(await media.readOriginal(selected?.contentId ?? source.id), image.bytes);
    assert.deepEqual(preview.changes.filter((row) => row.path.startsWith('首页封面')), scenario === 'unchanged' ? []
      : [{ path: '首页封面 / source / id', before: stable.id, after: expectedId }]);
    assert.deepEqual(await store.compare(before.draft.revision, result.draft.revision), preview.changes);
  });
}

test('a V2 null archive explicitly clears a saved cover in both preview and apply', async (t) => {
  const source = await workspace(t);
  const target = await workspace(t);
  const cleared = await source.store.save({ expectedRevision: '0', profile, entranceCover: null });
  const before = await target.store.save({ expectedRevision: '0', profile, entranceCover: cover });
  assert.ok(cleared.ok && before.ok);
  const file = await collect(await source.backup.download(cleared.draft.revision));
  const preview = await target.backup.stage(upload(file));
  assert.deepEqual(preview.beforeSite, { coverLabel: cover.title, artworkCount: null, includesAi01: false });
  assert.deepEqual(preview.afterSite, { coverLabel: '无封面', artworkCount: null, includesAi01: false });
  assert.deepEqual(preview.changes, [{ path: '首页封面', before: cover, after: null }]);
  const result = await target.backup.apply(preview.id, before.draft.revision);
  assert.ok(result.ok);
  assert.equal(result.draft.schemaVersion, 2);
  assert.equal(result.draft.entranceCover, null);
  assert.deepEqual(await target.store.compare(before.draft.revision, result.draft.revision), preview.changes);
});

test('exports an existing private asset without extra media and rejects damaged extra derivative bytes', async (t) => {
  const donor = await workspace(t);
  const empty = await workspace(t);
  const original = await sharp({ create: { width: 8, height: 5, channels: 3, background: '#754320' } }).png().toBuffer();
  const { asset } = await donor.media.import(upload(original), 'png', new AbortController().signal);
  const entranceCover: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: asset.id } };
  const local = createPrivateBackup(donor.root, donor.store, donor.media, new Set(), async (draft) => ({
    draft: { ...draft, schemaVersion: 2, entranceCover },
  }));
  const preview = await empty.backup.stage(upload(await collect(await local.download('0'))));
  assert.equal(preview.addedAssets, 1);
  await empty.backup.close();
  const damaged = createPrivateBackup(empty.root, empty.store, empty.media, new Set(), async (draft) => ({
    draft: { ...draft, schemaVersion: 2, entranceCover },
    extraMedia: [{ record: asset, read: async (part) => {
      if (part === 'original') return original;
      const bytes = await donor.media.readVariant(asset.id, part);
      if (part === 'full') bytes[0] ^= 1;
      return bytes;
    } }],
  }));
  await assert.rejects(async () => collect(await damaged.download('0')), /摘要/);
  assert.deepEqual(await empty.media.list(), []);
});

test('V1 restore preview shows ai-01 reappearing in the public collection while the inherited cover stays cleared', async (t) => {
  const { root, store, media } = await workspace(t);
  const former = publicWork('former');
  const hidden = publicWork('hidden', { published: false });
  const archived = publicWork('archived');
  const artworks = originalArtworks([former, publicWork('ai-01', { featuredInEntrance: true }), hidden, archived]);
  artworks[3].archived = true;
  const inherited = [former, publicWork('ai-01', { published: false })];
  const legacy = new Set([...inherited, hidden, archived].map((item) => item.id));
  let reads = 0;
  const backup = createPrivateBackup(root, store, media, legacy, undefined, async () => {
    reads++;
    return { artworks: inherited, entranceCover: null };
  });
  const incoming = encodeManifest({ schemaVersion: 1, revision: '0', profile, media: { assets: [], artworks } }, []);
  const preview = await backup.stage(upload(incoming.header));
  assert.equal(reads, 1);
  assert.deepEqual(preview.beforeSite, { coverLabel: '无封面', artworkCount: 1, includesAi01: false });
  assert.deepEqual(preview.afterSite, { coverLabel: '无封面', artworkCount: 2, includesAi01: true });
  assert.equal((await store.read()).media, undefined);
  const applied = await backup.apply(preview.id, preview.expectedRevision);
  assert.ok(applied.ok);
  assert.deepEqual(applied.draft.media?.artworks.filter((item) => item.public && !item.archived).map((item) => item.id),
    ['former', 'ai-01']);
});

for (const featured of [false, true]) {
  test('V1 effective cover uses visitor ordering after draft projection, featured=' + featured, async (t) => {
    const { root, store, media } = await workspace(t);
    const collection = [
      publicWork('unsorted', { featuredInEntrance: featured }),
      publicWork('hidden', { order: 0, published: false, featuredInEntrance: true }),
      publicWork('z', { order: 3, featuredInEntrance: featured }),
      publicWork('a', { order: 3, featuredInEntrance: featured }),
      publicWork('first', { order: 1 }),
      publicWork('a-first-tie', { order: 1 }),
    ];
    const backup = createPrivateBackup(root, store, media, new Set(collection.map((item) => item.id)),
      undefined, async () => ({ artworks: collection }));
    const artworks = originalArtworks(collection).filter((item) => item.id !== 'unsorted');
    const archive = encodeManifest({ schemaVersion: 1, revision: '0', profile, media: { assets: [], artworks } }, []);
    const preview = await backup.stage(upload(archive.header));
    assert.deepEqual(preview.beforeSite, { coverLabel: featured ? 'z' : 'first', artworkCount: 5, includesAi01: false });
    assert.deepEqual(preview.afterSite, { coverLabel: featured ? 'z' : 'first', artworkCount: 4, includesAi01: false });
  });
}

for (const saveMode of ['omitted cover', 'resent cover'] as const) {
  test('rebinding a stable cover ID clears image metadata and keeps its historical consent: ' + saveMode, async (t) => {
    const { root, store, media } = await workspace(t);
    const stable = await importFixtureImage(media, '#231274');
    const other = await importFixtureImage(media, '#15c435');
    const entranceCover: EntranceCoverDraft = {
      ...cover, source: { kind: 'asset', id: stable.id },
      aiMeta: { prompt: 'Fixture prompt', negativePrompt: 'Fixture exclusion', publicPromptVisible: true, seed: 73 },
      photoMeta: { camera: 'Fixture camera', photographerNote: 'Fixture note' },
    };
    const original = binding(stable.id, saveMode === 'omitted cover' ? stable.id : other.id);
    const setup = await store.save({ expectedRevision: '0', profile, media: { assets: [original], artworks: [] } });
    assert.ok(setup.ok);
    const first = await store.save({ expectedRevision: setup.draft.revision, profile, entranceCover });
    assert.ok(first.ok);
    const edited = await store.save({ expectedRevision: first.draft.revision, profile,
      media: { assets: [{ ...original, label: 'Updated label' }], artworks: [] } });
    assert.ok(edited.ok);
    assert.deepEqual(edited.draft.entranceCover, entranceCover);
    const changed = await store.save({ expectedRevision: edited.draft.revision, profile,
      ...(saveMode === 'resent cover' ? { entranceCover } : {}),
      media: { assets: saveMode === 'omitted cover' ? [binding(stable.id, other.id)] : [], artworks: [] } });
    assert.ok(changed.ok);
    const reopened = createDraftStore(root, profile);
    const cleanCover = { ...cover, source: entranceCover.source };
    assert.deepEqual(changed.draft.entranceCover, cleanCover);
    assert.deepEqual((await reopened.read()).entranceCover, cleanCover);
    assert.deepEqual((await reopened.revision(edited.draft.revision))?.entranceCover, entranceCover);
    const restored = await reopened.restoreRevision(changed.draft.revision, edited.draft.revision);
    assert.ok(restored.ok);
    assert.deepEqual(restored.draft.entranceCover, entranceCover);
    assert.equal(restored.draft.media?.assets[0].contentId, original.contentId);
  });
}

for (const incomingDefault of [undefined, 'A different description', '  Original description  ']) {
  test('V1 preserves the effective image alt through candidate projection: ' + String(incomingDefault), async (t) => {
    const { root, store, media, backup } = await workspace(t);
    const stable = await importFixtureImage(media, '#681997');
    const image = await importFixtureImage(media, '#fbf1ec');
    const original = { ...binding(stable.id, image.id), alt: ' Original description ' };
    const legacy = await store.save({ expectedRevision: '0', profile,
      ...(incomingDefault === undefined ? {} : { media: { assets: [{ ...original, alt: incomingDefault }], artworks: [] } }) });
    assert.ok(legacy.ok);
    const archive = await collect(await backup.download(legacy.draft.revision));
    const entranceCover: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: stable.id }, alt: ' ',
      createdAt: '2026', catalogNumber: 'F-01', categoryBadge: 'PHOTO' };
    const before = await store.save({ expectedRevision: legacy.draft.revision, profile, entranceCover,
      media: { assets: [original], artworks: [] } });
    assert.ok(before.ok);
    const preview = await backup.stage(upload(archive));
    const restored = await backup.apply(preview.id, before.draft.revision);
    assert.ok(restored.ok);
    const snapshot = { schemaVersion: 1 as const, profile, artworks: [] };
    const candidate = await projectDraft({ snapshot, media: new Map(), snapshotBytes: Buffer.from(JSON.stringify(snapshot)),
      base: { root, branch: 'fixture', head: '0'.repeat(40), inputs: '0'.repeat(64), publicFiles: '0'.repeat(64) } }, restored.draft, media);
    assert.equal(candidate.snapshot.entranceCover?.image.alt, 'Original description');
    const display = (await media.list()).find((record) => record.id === image.id)?.display.sha256;
    assert.ok(display);
    assert.equal(candidate.snapshot.entranceCover?.image.display, '/media/studio/' + display + '.webp');
    assert.deepEqual(await store.compare(before.draft.revision, restored.draft.revision), preview.changes);
  });
}

test('V1 fallback uses the effective wing switches while collection totals include hidden wings', async (t) => {
  const { root, store, media } = await workspace(t);
  const collection = [publicWork('ai-01', { category: 'ai-art', featuredInEntrance: true }), publicWork('photo')];
  const photoOnly = { ...defaultSiteCopy, visible: { ...defaultSiteCopy.visible, 'ai-art': false } };
  const neitherWing = { ...photoOnly, visible: { ...photoOnly.visible, photography: false } };
  const backup = createPrivateBackup(root, store, media, undefined, undefined, async () => ({ artworks: collection, site: photoOnly }));
  const current = await store.save({ expectedRevision: '0', profile, site: defaultSiteCopy });
  assert.ok(current.ok);
  const inherited = await backup.stage(upload(await frozenV1()));
  const totals = { artworkCount: 2, includesAi01: true };
  assert.deepEqual(inherited.beforeSite, { ...totals, coverLabel: 'ai-01' });
  assert.deepEqual(inherited.afterSite, { ...totals, coverLabel: 'photo' });

  const hidden = encodeManifest({ schemaVersion: 1, revision: '0', profile, site: neitherWing }, []);
  const hiddenPreview = await backup.stage(upload(hidden.header));
  assert.deepEqual(hiddenPreview.afterSite, { ...totals, coverLabel: '无封面' });

  const independent = encodeManifest({ schemaVersion: 2, revision: '0', profile, site: neitherWing, entranceCover: cover }, []);
  const independentPreview = await backup.stage(upload(independent.header));
  assert.deepEqual(independentPreview.afterSite, { ...totals, coverLabel: cover.title });
});

for (const slot of ['saved replacement', 'implicit original', 'unchanged image'] as const) {
  test('raw save creates a cover and checks the selected slot content: ' + slot, async (t) => {
    const { root, store, media } = await workspace(t);
    const stable = await importFixtureImage(media, '#402031');
    const replacement = await importFixtureImage(media, '#536f89');
    const previousAssets = slot === 'implicit original' ? [] : [binding(stable.id, replacement.id)];
    const first = await store.save({ expectedRevision: '0', profile, media: { assets: previousAssets, artworks: [] } });
    assert.ok(first.ok);
    assert.equal(first.draft.entranceCover, undefined);

    const selected: EntranceCoverDraft = { ...cover, source: { kind: 'asset', id: stable.id },
      aiMeta: { prompt: 'Fixture prompt', negativePrompt: 'Fixture exclusion', publicPromptVisible: true },
      photoMeta: { camera: 'Fixture camera', photographerNote: 'Fixture annotation' } };
    const nextId = slot === 'saved replacement' ? stable.id : replacement.id;
    const body = JSON.stringify({ expectedRevision: first.draft.revision, profile, entranceCover: selected,
      media: { assets: [binding(stable.id, nextId)], artworks: [] } });
    const input = saveDraftSchema.parse(JSON.parse(body));
    assert.equal(input.entranceCover?.aiMeta?.publicPromptVisible, true);
    const saved = await store.save(input);
    assert.ok(saved.ok);
    const expected = slot === 'unchanged image' ? selected : { ...cover, source: selected.source };
    assert.deepEqual(saved.draft.entranceCover, expected);
    assert.equal(saved.draft.media?.assets[0].contentId, nextId);
    const reopened = createDraftStore(root, profile);
    assert.deepEqual((await reopened.read()).entranceCover, expected);
    assert.deepEqual(await reopened.revision(first.draft.revision), first.draft);
  });
}
