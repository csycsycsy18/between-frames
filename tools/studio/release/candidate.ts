import { derivativeImage, projectEntranceCover, sanctuaryImage } from './entrance-cover.ts';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from 'node:child_process';
import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import type { PublicContent } from '../../../src/content/types.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { createPublicPortfolio } from '../content/create-public-portfolio.ts';
import { artworkSchema, validatePublicContent } from '../content/validate-public-content.ts';
import { originalArtworks, type MediaUse } from '../content/media-content.ts';
import type { createMediaLibrary } from '../media/library.ts';
import { digestSchema } from '../media/records.ts';
import type { createDraftStore } from '../server/draft-store.ts';
import { projectLinks } from '../server/legacy-links.ts';
import { hasCode } from '../server/workspace.ts';
import { maxCandidateBytes, mediaName, mediaPath, readRegular, snapshotPath, sum } from './transaction.ts';

export type Draft = Awaited<ReturnType<ReturnType<typeof createDraftStore>['read']>>;
type Library = ReturnType<typeof createMediaLibrary>;
export const buildsFrom = ['src', 'public', 'tools/studio', 'index.html', 'package.json', 'package-lock.json',
  'vite.config.ts', 'eslint.config.js', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tsconfig.studio.json'];
export const mediaUrl = '/media/studio/';
const mediaEntry = (value: string) => mediaUrl + value + '.webp';
const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order;

export async function regularFiles(root: string, path: string, skip: (p: string) => boolean = () => false): Promise<string[]> {
  if (skip(path)) return [];
  const info = await lstat(join(root, path)).catch((error: unknown) => {
    if (hasCode(error, 'ENOENT')) return null;
    throw error;
  });
  if (!info) return [];
  if (info.isFile()) return [path];
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe path in the candidate inputs.');
  const children = (await readdir(join(root, path))).sort();
  return (await Promise.all(children.map((name) => regularFiles(root, path + '/' + name, skip)))).flat();
}

const baseSchema = z.strictObject({
  root: z.string().startsWith('/').max(4096),
  branch: z.string().max(1024),
  head: z.string().regex(/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u),
  inputs: digestSchema, publicFiles: digestSchema,
});
const packageSchema = z.strictObject({
  version: z.union([z.literal(1), z.literal(2)]), base: baseSchema, snapshot: z.unknown(),
  media: z.record(z.string().regex(mediaName), z.string()),
});
export type Base = z.infer<typeof baseSchema>;
export type Candidate = { base: Base; snapshot: PublicContent; media: Map<string, Buffer> };

function git(root: string, ...args: string[]) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).replace(/\r?\n$/u, '');
}

export async function contentState(root: string) {
  const actualRoot = git(root, 'rev-parse', '--show-toplevel');
  if (actualRoot !== root) throw new Error('Candidate path is not the Git worktree root.');
  const identity = { root, branch: git(root, 'branch', '--show-current'), head: git(root, 'rev-parse', 'HEAD') };
  const sources = (await Promise.all(buildsFrom.map((path) => regularFiles(root, path,
    (p) => p === snapshotPath || (p.startsWith(mediaPath + '/') && mediaName.test(p.slice(mediaPath.length + 1))))))).flat().sort();
  const inputs = sum(JSON.stringify(await Promise.all(sources.map(async (path) => {
    const bytes = await readRegular(join(root, path));
    if (!bytes) throw new Error('A build input disappeared.');
    return [path, sum(bytes)];
  }))));
  const snapshot = await readRegular(join(root, snapshotPath));
  if (!snapshot) throw new Error('The public snapshot is missing.');
  const managed = await regularFiles(root, mediaPath);
  const media = new Map<string, Buffer>();
  let bytes = snapshot.length;
  for (const path of managed) {
    const name = path.slice(mediaPath.length + 1);
    if (!mediaName.test(name)) {
      const file = await readRegular(join(root, path));
      if (!file) throw new Error('A build input disappeared.');
      continue;
    }
    const file = await readRegular(join(root, path));
    if (!file || sum(file) + '.webp' !== name) throw new Error('An existing managed derivative failed verification.');
    bytes += file.length;
    if (bytes > maxCandidateBytes) throw new Error('The current public files exceed the candidate size limit.');
    media.set(name, file);
  }
  const checked = validatePublicContent(JSON.parse(snapshot.toString('utf8')), join(root, 'public'));
  if (!checked.ok) throw new Error('The current public snapshot is invalid.');
  const publicFiles = sum(JSON.stringify([sum(snapshot), ...[...media.keys()].sort()]));
  return { base: { ...identity, inputs, publicFiles }, snapshot: checked.content, media, snapshotBytes: snapshot };
}
export type ContentState = Awaited<ReturnType<typeof contentState>>;

export function sameBase(a: Base, b: Base) {
  return a.root === b.root && a.branch === b.branch && a.head === b.head &&
    a.inputs === b.inputs && a.publicFiles === b.publicFiles;
}

export function publicImages(snapshot: Pick<PublicContent, 'artworks' | 'portfolio' | 'entranceCover'>) {
  const images: Array<{ path: string; width?: number; height?: number; alt?: string }> = [];
  for (const { image } of [...snapshot.artworks, ...(snapshot.entranceCover ? [snapshot.entranceCover] : [])]) {
    images.push({ path: image.display, width: image.width, height: image.height, alt: image.alt },
      { path: image.full, alt: image.alt });
    for (const entry of image.srcSet?.split(',') ?? []) {
      const [path, size] = entry.trim().split(/\s+/u);
      images.push({ path, width: size?.endsWith('w') ? Number(size.slice(0, -1)) : undefined, alt: image.alt });
    }
  }
  for (const project of snapshot.portfolio?.projects ?? []) {
    for (const image of [...(project.cover ? [project.cover] : []), ...project.screenshots]) {
      images.push({ ...image, path: image.src });
    }
  }
  return images;
}

export async function projectDraft(base: ContentState, draft: Draft, library: Library, preview = false, legacy = base.snapshot.artworks) {
  const eligible = ({ archived, public: visible }: { archived: boolean; public: boolean }) => !archived && (preview || visible);
  const records = await library.list();
  const physical = new Map(records.map((item) => [item.id, item]));
  const assets = new Map(draft.media?.assets.map((asset) => [asset.id, asset]));
  const newMedia = new Map<string, { id: string; kind: 'display' | 'full' }>();
  const recordFor = (use: MediaUse) => {
    const asset = assets.get(use.id);
    const record = physical.get(asset?.contentId ?? use.id);
    if (!physical.has(use.id) || !record || asset?.archived) throw new Error('作品引用的素材不可用。');
    return { record, alt: use.alt?.trim() || asset?.alt.trim() };
  };
  const derive = (record: typeof records[number], kind: 'display' | 'full') => {
    const hash = record[kind].sha256;
    newMedia.set(hash + '.webp', { id: record.id, kind });
    return mediaEntry(hash);
  };
  const original = new Map([...base.snapshot.artworks, ...legacy].map((item) => [item.id, item]));
  const previousRows = new Map(originalArtworks(base.snapshot.artworks).map((row, index) =>
    [row.id, { row, index, publicWork: base.snapshot.artworks[index] }]));
  const selected = draft.media?.artworks.filter(eligible);
  let lastIndex = -1;
  const keepsDeclarationOrder = selected?.every((work) => {
    const previous = previousRows.get(work.id);
    if (!previous || previous.index <= lastIndex || work.order !== previous.row.order) return false;
    lastIndex = previous.index;
    return true;
  });
  if (selected && !keepsDeclarationOrder) selected.sort(byOrder);
  const artworks = selected ? selected.map((work): ArtworkItem => {
    const previous = previousRows.get(work.id);
    if (previous && isDeepStrictEqual(original.get(work.id)?.image, previous.publicWork.image) &&
        isDeepStrictEqual(JSON.parse(JSON.stringify(work)), JSON.parse(JSON.stringify(previous.row)))) {
      // An unchanged original keeps its exact public fields, including absent flags and optional order.
      return previous.publicWork;
    }
    const { image: use, legacyId, legacySource, public: visible, archived, aiMeta, ...fields } = work;
    void visible;
    void archived;
    let metadata: unknown;
    if (aiMeta) {
      const { prompt, negativePrompt, ...safe } = aiMeta;
      const complete = safe.generator?.trim() && safe.themeTag?.trim() && safe.aspectSpec?.trim();
      if (complete || !preview) {
        metadata = safe.publicPromptVisible === true ? { ...safe, prompt, negativePrompt } : safe;
      }
    }
    function validate(item: Omit<ArtworkItem, 'aiMeta'>) {
      const result = artworkSchema.safeParse({ ...item, ...(metadata ? { aiMeta: metadata } : {}) });
      if (!result.success) {
        const fields = result.error.issues.map((issue) => issue.path.join('.')).join('、');
        throw new Error('作品公开字段无效 · ' + work.id + ' · ' + fields);
      }
      return result.data;
    }
    const old = legacyId === work.id ? original.get(legacyId) : undefined;
    if (!use && legacySource === 'sanctuary' && legacyId === 'ai-01' && legacyId === work.id) {
      return validate({ ...fields, image: sanctuaryImage, isPlaceholder: true, published: true });
    }
    if (!use) {
      if (!old) throw new Error('作品缺少图片。');
      return validate({ ...fields, image: old.image, isPlaceholder: old.isPlaceholder, placeholderNote: old.placeholderNote, published: true });
    }
    const { record, alt } = recordFor(use);
    if (!alt?.trim() && !preview) throw new Error('公开作品图片需要替代文字。');
    derive(record, 'display');
    derive(record, 'full');
    return validate({ ...fields, published: true, isPlaceholder: false,
      image: derivativeImage(record, alt || work.title, old?.image.dominantTint) });
  }) : base.snapshot.artworks;
  // Explicitly project links. The editor's placement and private fields stay in its draft.
  const links = draft.collections?.links.filter(eligible)
    .map((link) => ({ ...link, public: true as const }));
  const profile = links ? { ...draft.profile, links: projectLinks(links) } : draft.profile;
  const collections = draft.collections ? {
    ...draft.collections, projects: draft.collections.projects.filter(eligible).map((item) => ({
      ...item, public: true,
      cover: item.cover && imageUse(item.cover, item.title, preview),
      screenshots: item.screenshots?.map((use) => imageUse(use, item.title, preview)),
    })),
    experiences: draft.collections.experiences.filter(eligible).map((item) => ({ ...item, public: true })),
  } : undefined;

  function imageUse(use: MediaUse, title: string, privatePreview: boolean) {
    const { alt } = recordFor(use);
    return privatePreview ? { ...use, alt: alt || title } : use;
  }

  const approved = new Map<string, { src: string; width: number; height: number }>();
  for (const project of collections?.projects ?? []) {
    for (const use of [...(project.cover ? [project.cover] : []), ...(project.screenshots ?? [])]) {
      const { record } = recordFor(use);
      const { width, height } = record.display;
      approved.set(record.id, { src: derive(record, 'display'), width, height });
    }
  }
  const portfolio = collections ? createPublicPortfolio(collections, draft.media, [...physical.keys()], approved) : base.snapshot.portfolio;
  const site = draft.site ?? base.snapshot.site;
  // Upload and archive IDs never form an output path. Each file name uses its derivative digest.
  const entranceCover = projectEntranceCover(draft.entranceCover, base.snapshot.entranceCover, (id) => {
    const asset = recordFor({ id });
    derive(asset.record, 'display');
    derive(asset.record, 'full');
    return asset;
  }, preview);
  const snapshot: PublicContent = { profile, artworks,
    ...(entranceCover === undefined ? { schemaVersion: 1 } : { schemaVersion: 2, entranceCover }),
    ...(site ? { site } : {}), ...(portfolio ? { portfolio } : {}) };
  const media = new Map<string, Buffer>();
  let accumulated = 0;
  for (const { path } of publicImages(snapshot)) {
    if (!path.startsWith(mediaUrl)) continue;
    const name = path.slice(mediaUrl.length);
    if (media.has(name)) continue;
    const recovered = !base.media.has(name) && records.find(({ display, full }) =>
      display.sha256 + '.webp' === name || full.sha256 + '.webp' === name);
    const derivative = newMedia.get(name) ?? (recovered ? { id: recovered.id,
      kind: recovered.display.sha256 + '.webp' === name ? 'display' as const : 'full' as const } : undefined);
    const bytes = derivative ? await library.readVariant(derivative.id, derivative.kind) : base.media.get(name);
    if (!bytes) throw new Error('缺少公开图片的派生文件。');
    accumulated += bytes.length;
    if (accumulated > maxCandidateBytes * 0.7) throw new Error('派生文件超出候选容量。');
    media.set(name, bytes);
  }
  return { base: base.base, snapshot, media } satisfies Candidate;
}

export function exportCandidate(candidate: Candidate) {
  const payload = JSON.stringify({ version: candidate.snapshot.schemaVersion, base: candidate.base, snapshot: candidate.snapshot,
    media: Object.fromEntries([...candidate.media].sort(([a], [b]) => a.localeCompare(b))
      .map(([name, bytes]) => [name, bytes.toString('base64')])) });
  if (Buffer.byteLength(payload) > maxCandidateBytes) throw new Error('候选 JSON 超出容量。');
  return payload;
}

export function importCandidate(value: unknown): Candidate {
  const parsed = packageSchema.safeParse(value);
  if (!parsed.success || Object.keys(parsed.data.media).length > 1000) throw new Error('公开候选格式或版本不受支持。');
  const media = new Map<string, Buffer>();
  let encodedBytes = 0;
  for (const [name, encoded] of Object.entries(parsed.data.media)) {
    encodedBytes += encoded.length;
    if (encodedBytes > maxCandidateBytes) throw new Error('候选图片超出容量。');
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.toString('base64') !== encoded || sum(bytes) + '.webp' !== name) throw new Error('候选图片摘要不匹配。');
    media.set(name, bytes);
  }
  const snapshot = parsed.data.snapshot;
  if (typeof snapshot !== 'object' || !snapshot || !('schemaVersion' in snapshot) || snapshot.schemaVersion !== parsed.data.version) {
    throw new Error('公开候选包与快照的版本不一致。');
  }
  // The snapshot schema and media references are checked against the isolated candidate directory.
  return { base: parsed.data.base, snapshot: parsed.data.snapshot as PublicContent, media };
}

export function privateValues(draft: Draft, approvedCover?: ArtworkItem | null) {
  const values = new Set<string>();
  const privateEntry = (entry: { public: boolean; archived: boolean; title: string; details?: string; summary?: string; href?: string }) => {
    if (entry.public && !entry.archived) return;
    for (const value of [entry.title, entry.details, entry.summary, entry.href]) if (value && value.length >= 8) values.add(value);
  };
  for (const work of draft.media?.artworks ?? []) {
    privateEntry({ ...work, details: work.description, summary: work.subtitle });
    if (!work.public || work.archived || work.aiMeta?.publicPromptVisible !== true) {
      for (const value of [work.aiMeta?.prompt, work.aiMeta?.negativePrompt]) if (value && value.length >= 8) values.add(value);
    }
  }
  for (const entries of Object.values(draft.collections ?? {})) for (const entry of entries) privateEntry(entry);
  if (draft.entranceCover?.aiMeta?.publicPromptVisible !== true) {
    for (const value of [draft.entranceCover?.aiMeta?.prompt, draft.entranceCover?.aiMeta?.negativePrompt]) {
      if (value && value.length >= 8) values.add(value);
    }
  }
  // A promoted work remains in the private archive. Its independently approved cover fields may be identical.
  if (approvedCover) {
    const publicFields = [approvedCover.title, approvedCover.subtitle, approvedCover.description,
      approvedCover.image.alt, approvedCover.aiMeta?.prompt, approvedCover.aiMeta?.negativePrompt];
    for (const field of publicFields) if (field) values.delete(field);
  }
  return values;
}

export function publishedRecords(snapshot: PublicContent) {
  const result = new Map<string, unknown>([['个人资料', snapshot.profile], ['页面文案', snapshot.site],
    ['作品展示顺序', snapshot.artworks.map(({ id }) => id)],
    ['项目展示顺序', (snapshot.portfolio?.projects ?? []).map(({ id }) => id)],
    ['经历展示顺序', (snapshot.portfolio?.experiences ?? []).map(({ id }) => id)]]);

  if (snapshot.entranceCover !== undefined) result.set('首页封面', snapshot.entranceCover);
  for (const work of snapshot.artworks) result.set('作品档案 / ' + work.id, work);
  for (const work of snapshot.portfolio?.projects ?? []) result.set('技术项目 / ' + work.id, work);
  for (const work of snapshot.portfolio?.experiences ?? []) result.set('经历与荣誉 / ' + work.id, work);
  return result;
}
