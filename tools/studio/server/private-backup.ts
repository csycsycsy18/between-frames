import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Readable } from 'node:stream';
import { z } from 'zod';
import { defaultSiteCopy, siteZoneVisible, type SiteCopy } from '../../../src/content/site-copy.ts';
import { getPublishedArtworks } from '../../../src/data/artworks.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { mediaProblem } from '../content/media-content.ts';
import type { createMediaLibrary } from '../media/library.ts';
import { maxFileBytes } from '../media/limits.ts';
import { digestSchema, type MediaRecord } from '../media/records.ts';
import { archiveParts, BackupError, encodeManifest, stageArchive, writePrivateJSON, type BackupManifest } from './backup-archive.ts';
import { compareDrafts, MAX_DRAFT_BYTES, readPrivateFile, revisionSchema, syncPrivateDirectory, type DraftDifference } from './draft-history.ts';
import { draftSchema, type createDraftStore, type Draft } from './draft-store.ts';
import { hasCode, verifyPrivateDirectory } from './workspace.ts';

const stagePrefix = '.studio-backup-import-';
const stageName = /^\.studio-backup-import-[a-zA-Z0-9]{6}$/u;
const marker = '.stage-owner';
const transactionFile = 'transaction.json';
const quarantineFile = '.retain-quarantine';
const journalSchema = z.strictObject({
  version: z.literal(1),
  source: z.string().regex(stageName),
  before: revisionSchema,
  after: z.uuid(),
  entries: z.array(z.strictObject({ id: digestSchema, device: z.string().regex(/^\d+$/u),
    inode: z.string().regex(/^\d+$/u), record: digestSchema })).max(1000),
}).refine(({ before, after, entries }) => before !== after && new Set(entries.map(({ id }) => id)).size === entries.length);
const hash = (value: Buffer) => createHash('sha256').update(value).digest('hex');

type BackupBaseline = { artworks: ArtworkItem[]; entranceCover?: ArtworkItem | null; site?: SiteCopy };
type SiteSummary = { coverLabel: string; artworkCount: number | null; includesAi01: boolean };

export type BackupPreview = {
  id: string;
  revision: string;
  expectedRevision: string;
  createdAt: string;
  totalAssets: number;
  addedAssets: number;
  changes: DraftDifference[];
  beforeSite: SiteSummary;
  afterSite: SiteSummary;
};

type Pending = { directory: string; manifest: BackupManifest; restoreDraft: Draft; report: BackupPreview };

type ArchivePart = 'original' | 'display' | 'full';
type ExtraMedium = { record: MediaRecord; read: (part: ArchivePart) => Promise<Buffer> };
export type MaterializeBackup = (draft: Draft) => Promise<{ draft: Draft; extraMedia?: ExtraMedium[] }>;

function retainedCoverId(id: string, contentId: string, incoming: Draft['media']) {
  // Studio resolves a stable ID through exactly one contentId lookup.
  const assets = incoming?.assets ?? [];
  function showsCurrentImage(candidate: string) {
    const binding = assets.find((asset) => asset.id === candidate);
    return !binding?.archived && (binding?.contentId ?? candidate) === contentId;
  }

  if (showsCurrentImage(id)) return id;
  if (showsCurrentImage(contentId)) return contentId;
  const alias = assets.find((asset) => !asset.archived && asset.contentId === contentId);
  if (alias) return alias.id;
  throw new BackupError('旧版备份的素材替换或归档设置与当前首页封面冲突，无法保留原图。', 409);
}

function draftForImport(current: Draft, incoming: Draft): Draft {
  if (incoming.entranceCover !== undefined || current.entranceCover === undefined) return incoming;
  let entranceCover = current.entranceCover;
  if (entranceCover?.source.kind === 'asset') {
    const stableId = entranceCover.source.id;
    const previousAsset = current.media?.assets.find((asset) => asset.id === stableId);
    const id = retainedCoverId(stableId, previousAsset?.contentId ?? stableId, incoming.media);
    let alt = entranceCover.alt;
    const previousDefault = previousAsset?.alt.trim();
    if (!alt.trim() && previousDefault) {
      const incomingDefault = incoming.media?.assets.find((asset) => asset.id === id)?.alt.trim();
      if (previousDefault !== incomingDefault) alt = previousDefault;
    }
    entranceCover = { ...entranceCover, alt, source: { kind: 'asset', id } };
  }
  return { ...incoming, schemaVersion: 2, entranceCover };
}

function summarizeSite(draft: Draft, baseline: BackupBaseline | undefined): SiteSummary {
  const published = draft.media
    ? draft.media.artworks.filter((work) => work.public && !work.archived).sort((a, b) => a.order - b.order)
    : baseline && getPublishedArtworks(baseline.artworks);
  const cover = draft.entranceCover === undefined ? baseline?.entranceCover : draft.entranceCover;
  let coverLabel = '待核对';
  if (cover !== undefined) {
    coverLabel = cover?.title ?? '无封面';
  } else if (baseline && published) {
    const site = draft.site ?? baseline.site ?? defaultSiteCopy;
    const inOpenWings = published.filter((work) => siteZoneVisible(site, work.category));
    const selected = inOpenWings.find((work) => work.featuredInEntrance) ?? inOpenWings[0];
    coverLabel = selected?.title ?? '无封面';
  }
  return { coverLabel, artworkCount: published?.length ?? null, includesAi01: published?.some((work) => work.id === 'ai-01') ?? false };
}

function sameVariant(a: MediaRecord['display'], b: MediaRecord['display']) {
  return a.sha256 === b.sha256 && a.width === b.width && a.height === b.height && a.bytes === b.bytes;
}

function sameMedium(a: MediaRecord, b: MediaRecord) {
  return a.bytes === b.bytes && a.format === b.format && a.width === b.width && a.height === b.height &&
    sameVariant(a.display, b.display) && sameVariant(a.full, b.full);
}

async function inspectDirectory(path: string) {
  try {
    const info = await lstat(path, { bigint: true });
    await verifyPrivateDirectory(path);
    return { device: String(info.dev), inode: String(info.ino) };
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return undefined;
    throw error;
  }
}

export function createPrivateBackup(storage: string, store: ReturnType<typeof createDraftStore>,
  media: ReturnType<typeof createMediaLibrary>, legacy = new Set<string>(), materialize?: MaterializeBackup,
  readBaseline?: () => Promise<BackupBaseline>) {
  const library = join(storage, 'media');
  const journal = join(storage, '.studio-backup-apply');
  let pending: Pending | undefined;
  let uploading = false;
  let applying = false;

  function checkReferences(draft: Draft, records: MediaRecord[]) {
    const issue = mediaProblem(draft.media, draft.collections?.projects ?? [], records.map(({ id }) => id), legacy, draft.entranceCover);
    if (issue) throw new BackupError('备份缺少有效的素材引用或当前站点的原有作品引用。');
  }

  async function available(mediaRecords: MediaRecord[], existing: MediaRecord[]) {
    const current = new Map(existing.map((record) => [record.id, record]));
    const added: MediaRecord[] = [];
    for (const source of mediaRecords) {
      const present = current.get(source.id);
      if (!present) { added.push(source); continue; }
      if (!sameMedium(present, source)) {
        throw new BackupError('同一素材已存在，但源图或派生图记录与备份不同。现有素材已保留。', 409);
      }
      await media.readOriginal(source.id);
      await media.readVariant(source.id, 'display');
      await media.readVariant(source.id, 'full');
    }
    return added;
  }

  async function download(revision: string) {
    const draft = await store.revision(revision);
    if (!draft) return undefined;
    const portable = materialize ? await materialize(draft) : { draft };
    if (portable.draft.revision !== revision) throw new BackupError('物化后的草稿修订与请求不一致。');
    const records = new Map((await media.list()).map((record) => [record.id, record]));
    const extraReaders = new Map<string, ExtraMedium['read']>();
    for (const { record, read } of portable.extraMedia ?? []) {
      const present = records.get(record.id);
      if (present) {
        if (!sameMedium(present, record)) throw new BackupError('封面素材与已有备份素材的记录不一致。');
        continue;
      }
      records.set(record.id, record);
      extraReaders.set(record.id, read);
    }
    const { manifest, header, length } = encodeManifest(portable.draft, [...records.values()]);
    checkReferences(manifest.draft, manifest.media);
    async function* bytes() {
      yield header;
      yield* archiveParts(manifest, (id, part) => {
        const read = extraReaders.get(id);
        if (read) return read(part);
        return part === 'original' ? media.readOriginal(id) : media.readVariant(id, part);
      });
    }
    return { bytes: bytes(), length };
  }

  async function dropStage() {
    if (!pending) return;
    await rm(pending.directory, { recursive: true, force: true });
    pending = undefined;
  }

  async function stage(source: Readable) {
    if (uploading || applying) throw new BackupError('已有私有备份正在校验。', 409);
    uploading = true;
    let directory: string | undefined;
    try {
      await verifyPrivateDirectory(storage);
      directory = await mkdtemp(join(storage, stagePrefix));
      await writePrivateJSON(join(directory, marker), basename(directory));
      const manifest = await stageArchive(source, directory, (incoming) => checkReferences(incoming.draft, incoming.media));
      const existing = await media.list();
      const added = await available(manifest.media, existing);
      const current = await store.read();
      const restoreDraft = draftForImport(current, manifest.draft);
      if (restoreDraft !== manifest.draft) {
        if (!draftSchema.safeParse(restoreDraft).success || Buffer.byteLength(JSON.stringify(restoreDraft)) > MAX_DRAFT_BYTES) {
          throw new BackupError('保留当前首页封面后，草稿超出支持范围。');
        }
        checkReferences(restoreDraft, [...existing, ...added]);
      }
      const baseline = await readBaseline?.();
      const report: BackupPreview = { beforeSite: summarizeSite(current, baseline), afterSite: summarizeSite(restoreDraft, baseline), id: randomUUID(), revision: manifest.draft.revision, expectedRevision: current.revision,
        createdAt: manifest.createdAt, totalAssets: manifest.media.length, addedAssets: added.length, changes: compareDrafts(current, restoreDraft) };
      await dropStage();
      pending = { directory, manifest, restoreDraft, report };
      directory = undefined;
      return report;
    } finally {
      try { if (directory) await rm(directory, { recursive: true, force: true }); }
      finally { uploading = false; }
    }
  }

  async function settleJournal() {
    if (!await inspectDirectory(journal)) return;
    const raw = await readPrivateFile(join(journal, transactionFile), 1024 * 1024);
    if (!raw) throw new BackupError('私有恢复记录无法读取。');
    const record = journalSchema.parse(JSON.parse(raw.toString('utf8')));
    const owner = await readPrivateFile(join(journal, marker), 256);
    if (!owner || JSON.parse(owner.toString('utf8')) !== record.source) throw new BackupError('私有恢复记录的归属无法确认。');
    const revision = await store.recoverTransactionBaseline(record.before);
    if (revision !== record.before && revision !== record.after) throw new BackupError('当前修订已变化，私有恢复记录已保留。', 409);
    const assets = join(journal, 'assets');
    await verifyPrivateDirectory(assets);
    const quarantineMarker = join(journal, quarantineFile);
    const quarantineRecorded = Boolean(await readPrivateFile(quarantineMarker, 64));
    let integrityFault = quarantineRecorded;
    for (const entry of record.entries) {
      const staged = join(assets, entry.id);
      const live = join(library, entry.id);
      const existingStage = await inspectDirectory(staged);
      const path = existingStage ? staged : live;
      const info = existingStage ?? await inspectDirectory(live);
      const bytes = await readPrivateFile(join(path, 'asset.json'), 4096);
      if (!info || info.device !== entry.device || info.inode !== entry.inode || !bytes || hash(bytes) !== entry.record ||
          (revision === record.after && existingStage)) throw new BackupError('恢复中的素材已变化，事务现场已保留。', 409);
      if (!existingStage) {
        try {
          await media.readOriginal(entry.id);
          await media.readVariant(entry.id, 'display');
          await media.readVariant(entry.id, 'full');
        } catch (error) {
          if (revision === record.after) throw error;
          // The inode and record prove this directory was introduced by the failed restore.
          integrityFault = true;
        }
      }
    }
    if (revision === record.before) {
      if (integrityFault && !quarantineRecorded) {
        await writePrivateJSON(quarantineMarker, true);
        await syncPrivateDirectory(journal);
      }
      for (const { id } of record.entries) {
        const staged = join(assets, id);
        if (!await inspectDirectory(staged)) await rename(join(library, id), staged);
      }
      await syncPrivateDirectory(library);
      await syncPrivateDirectory(assets);
    }
    const finished = join(storage, integrityFault ? '.studio-backup-quarantine-' + randomUUID() : record.source);
    if (await inspectDirectory(finished)) throw new BackupError('私有恢复暂存目录冲突。', 409);
    await rename(journal, finished);
    await syncPrivateDirectory(storage);
    if (integrityFault) {
      console.error('Studio quarantined staged media from a failed private backup restore.');
      return;
    }
    await rm(finished, { recursive: true, force: true }).catch(() => { console.error('Studio could not remove a finished private backup stage.'); });
  }

  async function recover() {
    await verifyPrivateDirectory(storage);
    if (await inspectDirectory(journal)) await media.withImportsPaused(settleJournal);
    for (const item of await readdir(storage, { withFileTypes: true })) {
      if (!item.isDirectory() || !stageName.test(item.name)) continue;
      const directory = join(storage, item.name);
      try {
        await verifyPrivateDirectory(directory);
        const owner = await readPrivateFile(join(directory, marker), 256);
        if (owner && JSON.parse(owner.toString('utf8')) === item.name) await rm(directory, { recursive: true, force: true });
      } catch { console.error('Studio could not verify an old private backup stage.'); }
    }
  }

  async function writeBackup(id: string, expectedRevision: string) {
    if (!pending || pending.report.id !== id) throw new BackupError('请重新选择有效的私有备份。', 409);
    const candidate = pending;
    const current = await store.read();
    if (expectedRevision !== candidate.report.expectedRevision || expectedRevision !== current.revision) {
      throw new BackupError('草稿修订已变化。请读取最新草稿，再次校验备份。', 409);
    }
    return media.withImportsPaused(async () => {
      if (await inspectDirectory(journal)) throw new BackupError('请先重启 Studio 完成上一份私有备份恢复。', 409);
      const added = await available(candidate.manifest.media, await media.list());
      if (added.length !== candidate.report.addedAssets) throw new BackupError('素材库已变化，请重新校验备份。', 409);
      if (!await store.checkpoint(current.revision, 'restore')) throw new BackupError('草稿修订已变化。', 409);
      const after = randomUUID();
      const assets = join(candidate.directory, 'assets');
      const entries: Array<z.infer<typeof journalSchema>['entries'][number]> = [];
      for (const asset of added) {
        const path = join(assets, asset.id);
        const info = await inspectDirectory(path);
        const record = await readPrivateFile(join(path, 'asset.json'), 4096);
        if (!info || !record || record.toString('utf8') !== JSON.stringify(asset) + '\n') {
          throw new BackupError('备份暂存素材已变化。', 409);
        }
        const parts = archiveParts({ ...candidate.manifest, media: [asset] }, async (_id, part) => {
          const name = part === 'original' ? 'original.' + asset.format : part + '.webp';
          const bytes = await readPrivateFile(join(path, name), maxFileBytes);
          if (!bytes) throw new BackupError('备份暂存素材缺失。', 409);
          return bytes;
        });
        for await (const bytes of parts) void bytes;
        entries.push({ id: asset.id, ...info, record: hash(record) });
      }
      pending = undefined;
      let moved = false;
      try {
        await writePrivateJSON(join(candidate.directory, transactionFile), {
          version: 1, source: basename(candidate.directory), before: current.revision, after, entries,
        });
        await syncPrivateDirectory(candidate.directory);
        await rename(candidate.directory, journal);
        moved = true;
        await syncPrivateDirectory(storage);
        const staged = join(journal, 'assets');
        for (const { id } of entries) {
          if (await inspectDirectory(join(library, id))) throw new BackupError('素材库已变化，请重新校验备份。', 409);
          await rename(join(staged, id), join(library, id));
        }
        await syncPrivateDirectory(staged);
        await syncPrivateDirectory(library);
        for (const { id } of entries) {
          await media.readOriginal(id);
          await media.readVariant(id, 'display');
          await media.readVariant(id, 'full');
        }
        const result = await store.importDraft(expectedRevision, candidate.restoreDraft, after);
        if (result.ok && !result.durable) return result; // The next start decides from the durable visible revision.
        await settleJournal();
        return result;
      } catch (error) {
        if (moved) {
          try { await settleJournal(); }
          catch (fault) {
            throw new AggregateError([error, fault], '恢复未能确认。请保留现场并重新打开 Studio 核实。', { cause: fault });
          }
        } else {
          await rm(candidate.directory, { recursive: true, force: true });
        }
        throw error;
      }
    });
  }

  async function apply(id: string, expectedRevision: string) {
    if (uploading || applying) throw new BackupError('已有私有备份操作正在进行。', 409);
    applying = true;
    try { return await writeBackup(id, expectedRevision); }
    finally { applying = false; }
  }

  return { download, stage, apply, recover, close: dropStage, needsRecovery: async () => Boolean(await inspectDirectory(journal)) };
}
