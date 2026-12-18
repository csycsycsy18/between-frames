import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import sharp from 'sharp';
import { publicEntranceCoverSchema } from '../content/validate-public-content.ts';
import { catalogue, type EntranceCoverDraft } from '../content/media-content.ts';
import type { createMediaLibrary } from '../media/library.ts';
import { fullEdge, maxFileBytes, maxPixels } from '../media/limits.ts';
import type { MediaRecord } from '../media/records.ts';
import { imageChunksOnly } from '../media/webp.ts';
import { readRegular, snapshotPath, sum } from '../release/transaction.ts';
import type { Draft } from './draft-store.ts';
import type { MaterializeBackup } from './private-backup.ts';

export function publishedCover(snapshot: { schemaVersion?: unknown; entranceCover?: unknown }) {
  if (snapshot.schemaVersion === 2) return publicEntranceCoverSchema.nullable().parse(snapshot.entranceCover);
  if (snapshot.schemaVersion !== 1) throw new Error('公开快照版本无效。');
  if (snapshot.entranceCover !== undefined) throw new Error('独立首页封面需要 V2 公开快照。');
  return undefined;
}

// A fresh checkout may have only the published derivatives. Its portable backup retains both exact WebPs.
export async function materializeCoverBackup(root: string, library: ReturnType<typeof createMediaLibrary>, draft: Draft): ReturnType<MaterializeBackup> {
  if (draft.entranceCover !== undefined) return { draft };
  const bytes = await readRegular(join(root, snapshotPath));
  if (!bytes) throw new Error('公开快照缺失。');
  const cover = publishedCover(JSON.parse(bytes.toString('utf8')));
  if (cover === undefined) return { draft };
  if (cover === null) return { draft: { ...draft, schemaVersion: 2 as const, entranceCover: null } };
  return retainableCover(root, library, draft, cover);
}

export async function retainableCover(root: string, library: ReturnType<typeof createMediaLibrary>, draft: Draft, cover: ArtworkItem): ReturnType<MaterializeBackup> {
  const { title, subtitle, description, catalogNumber, categoryBadge, createdAt, category, frameVariant, aspectRatio, aiMeta, photoMeta } = cover;
  const editable = (source: EntranceCoverDraft['source']): Draft => ({
    ...draft, schemaVersion: 2, entranceCover: { source, title, subtitle, description, catalogNumber, categoryBadge, createdAt,
      category, frameVariant, aspectRatio, aiMeta, photoMeta, dominantTint: cover.image.dominantTint,
      ...(cover.placeholderNote ? { placeholderNote: cover.placeholderNote } : {}), alt: cover.image.alt ?? title },
  });
  if (cover.isPlaceholder) return { draft: editable({ kind: 'sanctuary' }) };

  const records = await library.list();
  const assets = catalogue(records.map(({ id }) => id), draft.media?.assets ?? []);
  const displayHash = cover.image.display.split('/').at(-1)!.slice(0, -5);
  const fullHash = cover.image.full.split('/').at(-1)!.slice(0, -5);
  const existing = records.filter((record) => record.display.sha256 === displayHash && record.full.sha256 === fullHash);
  const linked = assets.find((asset) => !asset.archived && existing.some((record) => record.id === asset.contentId));
  if (linked) return { draft: editable({ kind: 'asset', id: linked.id }) };

  async function readDerivative(digest: string) {
    const data = await readRegular(join(root, 'public/media/studio', digest + '.webp'), maxFileBytes);
    if (!data || sum(data) !== digest || !imageChunksOnly(data)) throw new Error('继承的封面派生图未通过摘要或元数据校验。');
    const decoder = sharp(data, { limitInputPixels: maxPixels, failOn: 'warning' });
    const { format, width, height } = await decoder.metadata();
    if (format !== 'webp' || !width || !height || Math.max(width, height) > fullEdge) throw new Error('继承的封面图片尺寸无效。');
    await decoder.stats();
    return { data, info: { sha256: digest, bytes: data.length, width, height } };
  }
  const display = await readDerivative(displayHash);
  const full = fullHash === displayHash ? display : await readDerivative(fullHash);
  if (display.info.width !== cover.image.width || display.info.height !== cover.image.height) throw new Error('封面清单与图片尺寸不一致。');
  // Store a lossless raster of the public full image as the portable source. No private original is available here.
  const raster = sharp(full.data, { limitInputPixels: maxPixels, failOn: 'warning' });
  let original = await raster.clone().png().toBuffer();
  const initialId = sum(original);
  if (assets.some((asset) => asset.id === initialId)) {
    // An archived or rebound record can already use these exact PNG bytes. Preserve that owner's record.
    original = await raster.clone().withExif({ IFD0: { ImageDescription: 'Derived from public Studio cover ' + randomUUID() } }).png().toBuffer();
  }
  if (original.length > maxFileBytes) throw new Error('继承封面的备份源图超过容量上限。');
  const id = sum(original);
  const record: MediaRecord = { schemaVersion: 1, id, format: 'png', bytes: original.length, importedAt: new Date().toISOString(),
    width: full.info.width, height: full.info.height, display: display.info, full: full.info };
  const payload = { original, display: display.data, full: full.data };
  return { draft: editable({ kind: 'asset', id }), extraMedia: [{ record, read: async (part: keyof typeof payload) => payload[part] }] };
}
