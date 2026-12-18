import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { build } from 'vite';
import type { ArtworkItem, ResponsiveArtworkImage } from '../../../../src/types/gallery.ts';
import { createPublicSnapshot } from '../../content/create-public-snapshot.ts';
import { catalogue, mediaDraftSchema, mediaProblem, type ArtworkDraft } from '../../content/media-content.ts';
import { createMediaLibrary } from '../../media/library.ts';
import type { MediaRecord } from '../../media/records.ts';

const source = fileURLToPath(new URL('../../../../', import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), 'studio-c3-candidate-'));
const site = join(scratch, 'site');
const storage = join(scratch, 'private');
const publicDirectory = join(site, 'public');
const output = join(publicDirectory, 'media', 'studio');
const marker = 'SYNTHETIC_C3_PRIVATE';
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');

try {
  await mkdir(output, { recursive: true });
  await mkdir(storage, { mode: 0o700 });
  await cp(join(source, 'src'), join(site, 'src'), { recursive: true });
  await cp(join(source, 'tools/studio'), join(site, 'tools/studio'), { recursive: true });
  for (const file of ['index.html', 'vite.config.ts', 'package.json', 'tsconfig.json', 'tsconfig.node.json', 'tsconfig.app.json', 'tsconfig.studio.json']) {
    await cp(join(source, file), join(site, file));
  }
  await cp(join(source, 'public', 'favicon.svg'), join(publicDirectory, 'favicon.svg'));
  await symlink(join(source, 'node_modules'), join(site, 'node_modules'), 'dir');

  const library = createMediaLibrary(storage);
  const signal = new AbortController().signal;
  const synthetic = (width: number, height: number, background: string) =>
    sharp({ create: { width, height, background, channels: 3 } });
  const original = await synthetic(3200, 1800, '#879e92').jpeg().withMetadata({ orientation: 6 })
    .withExifMerge({ IFD0: { Artist: marker }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '1/1 2/1 3/1' } })
    .toBuffer();
  const privateMetadata = await sharp(original).metadata();
  assert.equal(privateMetadata.orientation, 6);
  assert.ok(privateMetadata.exif?.includes(Buffer.from(marker)));
  const imports = await Promise.all([
    library.import(Readable.from([original]), 'jpg', signal),
    library.import(Readable.from([await synthetic(3200, 2000, '#cf9974').png().toBuffer()]), 'png', signal),
  ]);
  imports.push(await library.import(Readable.from([await synthetic(2800, 1750, '#7b91a0').webp().toBuffer()]), 'webp', signal));
  imports.push(await library.import(Readable.from([await synthetic(320, 240, '#c4c8a5').png().toBuffer()]), 'png', signal));
  imports.push(await library.import(Readable.from([await synthetic(160, 100, '#af638a').png().toBuffer()]), 'png', signal));
  const [a, b, p, mini, hidden] = imports.map(({ asset }) => asset);

  function work(id: string, title: string, image: { id: string; alt?: string }, fields: Partial<ArtworkDraft> = {}): ArtworkDraft {
    return {
      id, title, image, subtitle: '', description: 'Synthetic C3 visitor sample.', catalogNumber: id.toUpperCase(),
      categoryBadge: 'C3 fixture', createdAt: '2026.11', category: 'ai-art', frameVariant: 'salon-compact',
      aspectRatio: '3:4', order: 0, public: true, archived: false,
      featuredInEntrance: false, featuredInAtrium: false, ...fields,
    };
  }
  const media = mediaDraftSchema.parse({
    assets: [
      { id: a.id, contentId: a.id, label: 'Sage artwork', alt: 'Default sage description', archived: false },
      { id: b.id, contentId: b.id, label: 'Copper artwork', alt: 'Copper wash over a gallery panel', archived: false },
    ],
    artworks: [
      work('c3-sage', 'Sage Arch', { id: a.id, alt: 'Sage portrait cropped around an arch' }, {
        featuredInEntrance: true, featuredInAtrium: true, frameVariant: 'hero-museum',
        aiMeta: { generator: 'Synthetic fixture', themeTag: 'Arch', aspectSpec: 'Portrait',
          prompt: marker + '_PROMPT', publicPromptVisible: false, curatorNote: 'Sage catalogue note' },
      }),
      work('c3-copper', 'Copper Panel', { id: b.id }, { order: 1, aspectRatio: '16:9' }),
      work('c3-blue', 'Blue Photograph', { id: p.id, alt: 'Blue field on a photographic panel' }, {
        category: 'photography', frameVariant: 'collector-mat', order: 2, aspectRatio: '16:9',
        photoMeta: { story: 'Synthetic photography archive note', camera: 'Fixture camera' },
      }),
      work('c3-mini', 'Miniature Study', { id: mini.id, alt: 'Small square-edged study' }, { order: 3 }),
      work('c3-hidden', marker + '_HIDDEN', { id: hidden.id }, { public: false, order: 4 }),
    ],
  });
  const byId = new Map(imports.map(({ asset }) => [asset.id, asset]));
  const ids = [...byId.keys()];
  assert.equal(mediaProblem(media, [], ids, new Set()), undefined);
  const managed = new Map(catalogue(ids, media.assets).map((item) => [item.id, item]));

  async function variant(asset: MediaRecord, kind: 'display' | 'full') {
    const record = asset[kind];
    const bytes = await readFile(join(storage, 'media', asset.id, kind + '.webp'));
    assert.equal(sha256(bytes), record.sha256);
    const decoded = await sharp(bytes).metadata();
    assert.equal(decoded.format, 'webp');
    assert.deepEqual([decoded.width, decoded.height], [record.width, record.height]);
    assert.ok(!decoded.exif && !decoded.xmp && !decoded.iptc && !decoded.icc);
    assert.ok(!bytes.includes(Buffer.from(marker)));
    const filename = record.sha256 + '.webp';
    await writeFile(join(output, filename), bytes);
    return '/media/studio/' + filename;
  }

  const approved: ArtworkItem[] = [];
  for (const entry of media.artworks.filter((item) => item.public && !item.archived)) {
    assert.ok(entry.image);
    const item = managed.get(entry.image.id);
    assert.ok(item && !item.archived);
    const asset = byId.get(item.contentId);
    assert.ok(asset);
    const display = await variant(asset, 'display');
    const full = await variant(asset, 'full');
    const image: ResponsiveArtworkImage = {
      display, full,
      srcSet: display + ' ' + asset.display.width + 'w'
        + (asset.full.width > asset.display.width ? ', ' + full + ' ' + asset.full.width + 'w' : ''),
      width: asset.display.width, height: asset.display.height, dominantTint: '#879e92',
      alt: entry.image.alt?.trim() || item.alt.trim(),
    };
    assert.ok(image.alt);
    const { id, title, subtitle, description, catalogNumber, categoryBadge, createdAt, category,
      frameVariant, aspectRatio, order, featuredInEntrance, featuredInAtrium, aiMeta, photoMeta } = entry;
    approved.push({
      id, title, subtitle, description, catalogNumber, categoryBadge, createdAt, category,
      frameVariant, aspectRatio, order, featuredInEntrance, featuredInAtrium, isPlaceholder: false, image,
      aiMeta: aiMeta ? { ...aiMeta, generator: aiMeta.generator!, themeTag: aiMeta.themeTag!, aspectSpec: aiMeta.aspectSpec! } : undefined,
      photoMeta,
    });
  }
  assert.deepEqual([approved[0].image.width, approved[0].image.height], [900, 1600]);
  const snapshot = createPublicSnapshot({
    siteTitle: 'Between Frames', tagline: 'C3 synthetic visitor check', introLead: '',
    curatorName: 'Studio fixture', curatorRole: 'Validation', philosophy: '',
    interests: [], techStack: [], links: [],
  }, approved, publicDirectory);
  const json = JSON.stringify(snapshot, null, 2);
  assert.equal(snapshot.artworks.length, 4);
  assert.equal(snapshot.artworks[0].image.alt, 'Sage portrait cropped around an arch');
  assert.equal(snapshot.artworks[1].image.alt, 'Copper wash over a gallery panel');
  assert.equal(snapshot.artworks[3].image.srcSet?.split(',').length, 1);
  assert.ok(!json.includes(marker));
  await writeFile(join(site, 'src/content/public/site.json'), json + '\n');
  await build({ root: site, logLevel: 'warn' });
  const dist = join(site, 'dist');
  const entries = await readdir(dist, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((item) => item.isFile())) {
    const bytes = await readFile(join(entry.parentPath, entry.name));
    assert.ok(!bytes.includes(Buffer.from(marker)));
    assert.ok(!ids.includes(sha256(bytes)));
  }
  const derivatives = join(dist, 'media', 'studio');
  const candidates = await readdir(derivatives);
  const expected = new Set([a, b, p, mini].flatMap((asset) => [asset.display.sha256 + '.webp', asset.full.sha256 + '.webp']));
  assert.deepEqual(new Set(candidates), expected);
  for (const name of candidates) assert.equal(name, sha256(await readFile(join(derivatives, name))) + '.webp');
  assert.ok(!candidates.some((name) => name.startsWith(hidden.display.sha256) || name.startsWith(hidden.full.sha256)));
  const artifact = join(scratch, 'dist');
  await rename(dist, artifact);
  await writeFile(join(scratch, 'candidate.json'), json + '\n');
  await rm(site, { recursive: true, force: true });
  await rm(storage, { recursive: true, force: true });
  console.log('C3 verified synthetic output: ' + artifact);
} catch (error) {
  try {
    await rm(scratch, { recursive: true, force: true });
  } catch (cleanupError) {
    throw new AggregateError([error, cleanupError], 'C3 fixture and temporary cleanup failed.', { cause: cleanupError });
  }
  throw error;
}
