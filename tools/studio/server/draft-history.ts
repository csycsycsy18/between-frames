import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { mkdir, open, readdir, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import type { Draft } from './draft-store.ts';
import { hasCode, verifyPrivateDirectory } from './workspace.ts';

export const MAX_DRAFT_BYTES = 1024 * 1024;
export const revisionSchema = z.union([z.literal('0'), z.uuid()]);
const filename = /^(?:0|[a-f0-9-]{36})\.json$/iu;
const metadata = z.strictObject({
  revision: revisionSchema,
  capturedAt: z.iso.datetime(),
  reason: z.enum(['save', 'restore', 'candidate']),
});
export type HistoryEntry = z.infer<typeof metadata>;

export async function readPrivateFile(path: string, limit: number) {
  try {
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const info = await file.stat();
      if (!info.isFile() || info.nlink !== 1 || info.uid !== process.getuid?.() ||
          (info.mode & 0o077) !== 0 || info.size > limit) throw new Error('Unsafe or oversized Studio private file.');
      const bytes = await file.readFile();
      if (bytes.length !== info.size) throw new Error('Studio private file changed during read.');
      return bytes;
    } finally { await file.close(); }
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return undefined;
    throw error;
  }
}

export async function syncPrivateDirectory(directory: string) {
  const parent = await open(directory, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try { await parent.sync(); } finally { await parent.close(); }
}

export function createDraftHistory(storage: string, schema: z.ZodType<Draft>) {
  const root = join(storage, 'history');
  const checkpoint = metadata.extend({ draft: schema });

  async function directory(create = false) {
    await verifyPrivateDirectory(storage);
    if (create) {
      try {
        await mkdir(root, { mode: 0o700 });
        await syncPrivateDirectory(storage);
      } catch (error) { if (!hasCode(error, 'EEXIST')) throw error; }
    }
    try { await verifyPrivateDirectory(root); } catch (error) {
      if (!create && hasCode(error, 'ENOENT')) return undefined;
      throw error;
    }
    return root;
  }

  async function read(revision: string) {
    if (!revisionSchema.safeParse(revision).success || !await directory()) return undefined;
    const bytes = await readPrivateFile(join(root, revision + '.json'), MAX_DRAFT_BYTES + 4096);
    if (!bytes) return undefined;
    const result = checkpoint.parse(JSON.parse(bytes.toString('utf8')));
    if (result.revision !== revision || result.draft.revision !== revision) throw new Error('Studio history revision does not match its filename.');
    return result;
  }

  async function record(draft: Draft, reason: HistoryEntry['reason']) {
    await directory(true);
    const checked = schema.parse(draft);
    const existing = await read(draft.revision);
    if (existing) {
      if (JSON.stringify(existing.draft) !== JSON.stringify(checked)) throw new Error('Studio history revision has conflicting content.');
      return;
    }
    const value = { revision: draft.revision, capturedAt: new Date().toISOString(), reason, draft: checked };
    const bytes = Buffer.from(JSON.stringify(value) + '\n');
    if (bytes.length > MAX_DRAFT_BYTES + 4096) throw new Error('Studio history snapshot exceeds its size limit.');
    const temporary = join(root, '.capture-' + randomUUID());
    try {
      const file = await open(temporary, 'wx', 0o600);
      try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
      // The store serializes writers. A same-revision file is never replaced.
      const target = join(root, draft.revision + '.json');
      await rename(temporary, target);
      await syncPrivateDirectory(root);
    } finally {
      await unlink(temporary).catch((error: unknown) => { if (!hasCode(error, 'ENOENT')) throw error; });
    }
  }

  async function list(before?: string) {
    if (!await directory()) return { entries: [], more: false, unavailable: 0 };
    const names = (await readdir(root)).filter((name) => filename.test(name));
    const entries: HistoryEntry[] = [];
    let unavailable = 0;
    for (const name of names) {
      try {
        const value = await read(name.slice(0, -5));
        if (value) entries.push({ revision: value.revision, capturedAt: value.capturedAt, reason: value.reason });
      } catch { unavailable++; }
    }
    entries.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt) || a.revision.localeCompare(b.revision));
    const found = before === undefined ? -1 : entries.findIndex((entry) => entry.revision === before);
    const start = found + 1;
    return { entries: entries.slice(start, start + 50), more: entries.length > start + 50, unavailable };
  }

  return { read, list, record };
}

export type DraftDifference = { path: string; before?: unknown; after?: unknown };

export function compareDrafts(before: Draft, after: Draft) {
  const differences: DraftDifference[] = [];
  function add(path: string, oldValue: unknown, newValue: unknown) {
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) differences.push({ path, before: oldValue, after: newValue });
  }
  function values(path: string, oldValue: unknown, newValue: unknown) {
    if (oldValue && newValue && typeof oldValue === 'object' && typeof newValue === 'object' &&
        !Array.isArray(oldValue) && !Array.isArray(newValue)) {
      const a = oldValue as Record<string, unknown>;
      const b = newValue as Record<string, unknown>;
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) values(path + ' / ' + key, a[key], b[key]);
    } else add(path, oldValue, newValue);
  }
  function entries(path: string, a: { id: string }[] = [], b: { id: string }[] = []) {
    const former = new Map(a.map((item) => [item.id, item]));
    const next = new Map(b.map((item) => [item.id, item]));
    for (const id of new Set([...former.keys(), ...next.keys()])) values(path + ' / ' + id, former.get(id), next.get(id));
    add(path + ' / 顺序', [...former.keys()], [...next.keys()]);
  }
  values('个人资料', before.profile, after.profile);
  values('页面文案', before.site, after.site);
  entries('技术项目', before.collections?.projects, after.collections?.projects);
  entries('经历与荣誉', before.collections?.experiences, after.collections?.experiences);
  entries('链接', before.collections?.links, after.collections?.links);
  entries('素材库', before.media?.assets, after.media?.assets);
  entries('作品档案', before.media?.artworks, after.media?.artworks);
  values('个人头像', before.media?.avatar, after.media?.avatar);
  values('首页封面', before.entranceCover, after.entranceCover);
  return differences;
}
