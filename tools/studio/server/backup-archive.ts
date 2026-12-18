import { createHash } from 'node:crypto';
import { mkdir, open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import sharp from 'sharp';
import { z } from 'zod';
import { displayEdge, fullEdge, maxFileBytes, maxPixels } from '../media/limits.ts';
import { digestSchema, mediaRecordSchema, type MediaRecord } from '../media/records.ts';
import { imageChunksOnly } from '../media/webp.ts';
import { MAX_DRAFT_BYTES, syncPrivateDirectory } from './draft-history.ts';
import { draftSchema } from './draft-store.ts';

const kind = 'between-frames-studio-private-backup';
const maxManifest = 4 * 1024 * 1024;
export const maxBackupBytes = 8 * 1024 ** 3;
const archiveVersion = z.literal([1, 2]);
const manifestSchema = z.strictObject({
  kind: z.literal(kind),
  version: archiveVersion,
  createdAt: z.iso.datetime(),
  draft: draftSchema,
  draftSha256: digestSchema,
  media: z.array(mediaRecordSchema).max(1000),
}).refine(({ version, draft }) => version === draft.schemaVersion, { path: ['version'] });
export type BackupManifest = z.infer<typeof manifestSchema>;
export class BackupError extends Error {
  status: number;
  constructor(message: string, status = 422) {
    super(message);
    this.status = status;
  }
}

const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');

function parts(record: MediaRecord) {
  return [
    { kind: 'original', name: 'original.' + record.format, count: record.bytes, sha256: record.id,
      width: record.width, height: record.height, format: record.format },
    { kind: 'display', name: 'display.webp', count: record.display.bytes, format: 'webp', ...record.display },
    { kind: 'full', name: 'full.webp', count: record.full.bytes, format: 'webp', ...record.full },
  ] as const;
}

export function encodeManifest(draft: BackupManifest['draft'], media: MediaRecord[]) {
  const checked = draftSchema.parse(draft);
  const manifest = manifestSchema.parse({ kind, version: checked.schemaVersion, createdAt: new Date().toISOString(),
    draft: checked, draftSha256: hash(JSON.stringify(checked)), media });
  const header = Buffer.from(JSON.stringify(manifest) + '\n');
  return { header, length: header.length + verifyManifest(manifest), manifest };
}

function verifyManifest(manifest: BackupManifest) {
  if (Buffer.byteLength(JSON.stringify(manifest.draft)) > MAX_DRAFT_BYTES) {
    throw new BackupError('草稿超过容量。');
  }
  if (new Set(manifest.media.map(({ id }) => id)).size !== manifest.media.length) {
    throw new BackupError('备份媒体清单存在重复标识。');
  }
  let payload = 0;
  for (const asset of manifest.media) {
    for (const part of parts(asset)) {
      if (part.count > maxFileBytes || part.width * part.height > maxPixels ||
          (part.kind === 'display' && Math.max(part.width, part.height) > displayEdge) ||
          (part.kind === 'full' && Math.max(part.width, part.height) > fullEdge)) throw new BackupError('备份图片超过支持的尺寸或容量。');
      payload += part.count;
    }
  }
  if (payload > maxBackupBytes - maxManifest) throw new BackupError('备份超过容量上限。', 413);
  return payload;
}

export async function* archiveParts(manifest: BackupManifest, read: (id: string, kind: 'original' | 'display' | 'full') => Promise<Buffer>) {
  for (const asset of manifest.media) {
    for (const part of parts(asset)) {
      const data = await read(asset.id, part.kind);
      if (data.length !== part.count || hash(data) !== part.sha256) throw new BackupError('备份图片摘要不匹配。');
      yield data;
    }
  }
}

class ArchiveReader {
  readonly iterator: AsyncIterator<Buffer>;
  pending: Buffer = Buffer.alloc(0);
  constructor(source: Readable) {
    this.iterator = source.iterator({ destroyOnReturn: false }) as AsyncIterator<Buffer>;
  }
  async next() {
    const result = await this.iterator.next();
    if (result.done) return false;
    this.pending = Buffer.isBuffer(result.value) ? result.value : Buffer.from(result.value);
    return true;
  }
  async header() {
    let size = 0;
    const chunks: Buffer[] = [];
    while (await this.next()) {
      const newline = this.pending.indexOf(10);
      const chunk = newline === -1 ? this.pending : this.pending.subarray(0, newline);
      chunks.push(chunk);
      size += chunk.length;
      if (size > maxManifest) throw new BackupError('备份清单超过容量上限。', 413);
      if (newline !== -1) {
        this.pending = this.pending.subarray(newline + 1);
        return Buffer.concat(chunks, size);
      }
    }
    throw new BackupError('备份清单已截断。');
  }
  async consume(count: number, writer: (chunk: Buffer) => Promise<void>) {
    let remaining = count;
    while (remaining > 0) {
      if (this.pending.length === 0 && !await this.next()) throw new BackupError('备份媒体数据已截断。');
      const size = Math.min(remaining, this.pending.length);
      const chunk = this.pending.subarray(0, size);
      await writer(chunk);
      this.pending = this.pending.subarray(size);
      remaining -= size;
    }
  }
  async end() {
    if (this.pending.length || await this.next()) throw new BackupError('备份含有未列入清单的数据。');
  }
}

async function verifyImage(path: string, part: ReturnType<typeof parts>[number]) {
  try {
    const image = sharp(path, { limitInputPixels: maxPixels, failOn: 'warning' });
    const data = await image.metadata();
    if (data.format !== part.format || (data.pages ?? 1) !== 1 || data.width !== part.width || data.height !== part.height ||
        (part.kind !== 'original' && (!imageChunksOnly(await readFile(path)) ||
          data.exif || data.xmp || data.iptc || data.icc || data.orientation))) {
      throw new BackupError('备份图片的格式、尺寸或元数据不符合清单。');
    }
    await image.stats();
  } catch (error) {
    if (error instanceof BackupError) throw error;
    throw new BackupError('备份图片无法解码。');
  }
}

export async function stageArchive(source: Readable, directory: string, check: (manifest: BackupManifest) => void) {
  const reader = new ArchiveReader(source);
  try {
    const bytes = await reader.header();
    let header: unknown;
    try { header = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
    catch { throw new BackupError('备份清单 JSON 无效。'); }
    // Both formats authenticate the decoded wire draft before schema normalization.
    const envelope = z.looseObject({ kind: z.literal(kind), version: archiveVersion, draft: z.unknown(),
      draftSha256: digestSchema }).safeParse(header);
    if (!envelope.success) throw new BackupError('私有备份格式、版本或清单字段无效。');
    const rawDraft = JSON.stringify(envelope.data.draft);
    if (rawDraft === undefined || Buffer.byteLength(rawDraft) > MAX_DRAFT_BYTES || hash(rawDraft) !== envelope.data.draftSha256) {
      throw new BackupError('草稿摘要不匹配或超过容量。');
    }
    const checkSchema = manifestSchema.safeParse(header);
    if (!checkSchema.success) throw new BackupError('私有备份格式、版本或清单字段无效。');
    const manifest = checkSchema.data;
    verifyManifest(manifest);
    check(manifest);
    const assets = join(directory, 'assets');
    await mkdir(assets, { mode: 0o700 });
    for (const record of manifest.media) {
      const destination = join(assets, record.id);
      await mkdir(destination, { mode: 0o700 });
      for (const part of parts(record)) {
        const path = join(destination, part.name);
        const file = await open(path, 'wx', 0o600);
        const digest = createHash('sha256');
        try {
          await reader.consume(part.count, async (chunk) => {
            digest.update(chunk);
            await file.writeFile(chunk);
          });
          if (digest.digest('hex') !== part.sha256) throw new BackupError('备份图片摘要不匹配。');
          await file.sync();
        } finally { await file.close(); }
        await verifyImage(path, part);
      }
      await writePrivateJSON(join(destination, 'asset.json'), record);
      await syncPrivateDirectory(destination);
    }
    await reader.end();
    await syncPrivateDirectory(assets);
    await syncPrivateDirectory(directory);
    return manifest;
  } finally { await reader.iterator.return?.(); }
}

export async function writePrivateJSON(path: string, data: unknown) {
  const file = await open(path, 'wx', 0o600);
  try { await file.writeFile(JSON.stringify(data) + '\n'); await file.sync(); } finally { await file.close(); }
}
