import { siteCopySchema } from '../content/site-copy-schema.ts';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { open, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { entranceCoverDraftSchema, mediaDraftSchema } from '../content/media-content.ts';
import { collectionsSchema } from '../content/editor-content.ts';
import { profileSchema } from '../content/validate-public-content.ts';
import { projectLinks, reconcileLegacyLinks } from './legacy-links.ts';
import { compareDrafts, createDraftHistory, MAX_DRAFT_BYTES, revisionSchema } from './draft-history.ts';
import { hasCode, verifyPrivateDirectory } from './workspace.ts';

const revision = revisionSchema;
export const draftSchema = z.strictObject({
  schemaVersion: z.literal([1, 2]),
  revision,
  profile: profileSchema,
  collections: collectionsSchema.optional(),
  media: mediaDraftSchema.optional(),
  site: siteCopySchema.optional(),
  entranceCover: entranceCoverDraftSchema.nullable().optional(),
}).refine((draft) => draft.schemaVersion === (draft.entranceCover === undefined ? 1 : 2), {
  path: ['entranceCover'], message: 'An explicit entrance cover requires draft version 2.',
});
export const saveDraftSchema = z.strictObject({
  expectedRevision: revision,
  profile: profileSchema,
  collections: collectionsSchema.optional(),
  media: mediaDraftSchema.optional(),
  site: siteCopySchema.optional(),
  entranceCover: entranceCoverDraftSchema.nullable().optional(),
});

export const restoreDraftSchema = z.strictObject({ expectedRevision: revision, backupRevision: revision });
const storedDraftSchema = draftSchema.safeExtend({ rollback: z.unknown().optional() });

export type Draft = z.infer<typeof draftSchema>;
type StoredDraft = z.infer<typeof storedDraftSchema>;
type SaveDraft = z.infer<typeof saveDraftSchema>;
type RestoreDraft = z.infer<typeof restoreDraftSchema>;
function currentDraft(stored: StoredDraft): Draft {
  const { schemaVersion, revision, profile, collections, media, site, entranceCover } = stored;
  return { schemaVersion, revision, profile, ...(site ? { site } : {}), ...(collections ? { collections } : {}),
    ...(media ? { media } : {}), ...(entranceCover !== undefined ? { entranceCover } : {}) };
}
function coverForSave(current: Draft, input: SaveDraft) {
  const cover = input.entranceCover === undefined ? current.entranceCover : input.entranceCover;
  if (!input.media || cover?.source.kind !== 'asset') return cover;

  const { id } = cover.source;
  const previousContent = current.media?.assets.find((asset) => asset.id === id)?.contentId ?? id;
  const nextContent = input.media.assets.find((asset) => asset.id === id)?.contentId ?? id;
  if (previousContent === nextContent) return cover;

  // Both dossiers, including prompt publication consent, belong to the previous image.
  const replacement = { ...cover };
  delete replacement.aiMeta;
  delete replacement.photoMeta;
  return replacement;
}

class InvalidDraft extends Error {}
class UnsafeDraft extends Error {}

async function readDraft(path: string, onTime?: (time: number) => void): Promise<StoredDraft | null> {
  let file;
  try {
    file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return null;
    if (hasCode(error, 'ELOOP')) throw new UnsafeDraft('Unsafe Studio draft path.', { cause: error });
    throw error;
  }
  try {
    const info = await file.stat();
    onTime?.(info.mtimeMs);
    if (!info.isFile() || info.nlink !== 1 || info.uid !== process.getuid?.() || (info.mode & 0o077) !== 0) {
      throw new UnsafeDraft('Unsafe Studio draft file.');
    }
    if (info.size > 2 * MAX_DRAFT_BYTES + 256) throw new InvalidDraft('Studio draft is too large.');
    let json: unknown;
    try {
      json = JSON.parse(await file.readFile({ encoding: 'utf8' })) as unknown;
    } catch (error) {
      if (error instanceof SyntaxError) throw new InvalidDraft('Invalid Studio draft JSON.');
      throw error;
    }
    const parsed = storedDraftSchema.safeParse(json);
    if (!parsed.success) throw new InvalidDraft('Invalid Studio draft schema.');
    return parsed.data;
  } finally {
    await file.close();
  }
}

async function writeDraft(directory: string, name: string, draft: StoredDraft) {
  const temporary = join(directory, '.' + name + '-' + randomUUID() + '.tmp');
  const file = await open(temporary, 'wx', 0o600);
  let renamed = false;
  try {
    try {
      await file.writeFile(JSON.stringify(draft) + '\n', 'utf8');
      await file.sync();
    } finally {
      await file.close();
    }
    await rename(temporary, join(directory, name));
    renamed = true;
    try {
      const parent = await open(directory, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
      try {
        await parent.sync();
      } finally {
        await parent.close();
      }
      return true;
    } catch {
      // Rename already made the revision visible. Report uncertain durability to the caller.
      return false;
    }
  } finally {
    if (!renamed) {
      await unlink(temporary).catch((error: unknown) => {
        if (!hasCode(error, 'ENOENT')) {
          // Keep the original save error. An uncommitted file is never a recovery input.
          console.error('Unable to remove an uncommitted Studio draft file.');
        }
      });
    }
  }
}

export function createDraftStore(directory: string, profile: Draft['profile'], verifyMedia?: (draft: Draft) => Promise<string | undefined>) {
  const timeline = createDraftHistory(directory, draftSchema);
  const initial: Draft = { schemaVersion: 1, revision: '0', profile };
  let queued = Promise.resolve();

  function serialize<T>(action: () => Promise<T>) {
    const next = queued.then(action);
    queued = next.then(() => {}, () => {});
    return next;
  }

  const safetyNames = ['draft.restore-safety.json', 'draft.restore-safety-alt.json'] as const;

  async function recoverFile(name: string) {
    let modified = 0;
    try {
      const draft = await readDraft(join(directory, name), (time) => { modified = time; });
      return { draft, invalid: false, modified };
    } catch (error) {
      if (error instanceof InvalidDraft || error instanceof UnsafeDraft) return { draft: null, invalid: true, modified };
      throw error;
    }
  }

  async function read(): Promise<StoredDraft> {
    await verifyPrivateDirectory(directory);
    let current: StoredDraft | null = null;
    let corrupt = false;
    try {
      current = await readDraft(join(directory, 'draft.json'));
    } catch (error) {
      if (!(error instanceof InvalidDraft)) throw error;
      corrupt = true;
    }
    if (current) return current;
    const previous = await recoverFile('draft.previous.json');
    const safeties = (await Promise.all(safetyNames.map(recoverFile))).sort((a, b) => b.modified - a.modified);
    const recovered = previous.draft ?? safeties.find(({ draft }) => draft)?.draft;
    if (recovered) {
      const preceding = safeties.find(({ draft }) => draft && draft.revision !== recovered.revision)?.draft;
      return preceding ? { ...recovered, rollback: currentDraft(preceding) } : recovered;
    }
    if (corrupt || previous.invalid || safeties.some(({ invalid }) => invalid)) {
      throw new Error('No valid Studio draft is available.');
    }
    return (await timeline.read('0'))?.draft ?? initial;
  }

  function save(input: SaveDraft) {
    return serialize(async () => {
      const current = currentDraft(await read());
      if (input.expectedRevision !== current.revision) {
        return { ok: false as const, revision: current.revision };
      }
      // Refuse an unsafe prior path even when the current draft is healthy.
      try {
        await readDraft(join(directory, 'draft.previous.json'));
      } catch (error) {
        if (!(error instanceof InvalidDraft)) throw error;
      }
      const collections = input.collections ?? (current.collections ? {
        ...current.collections,
        links: reconcileLegacyLinks(current.collections.links, input.profile.links),
      } : undefined);
      const profile = collections ? { ...input.profile, links: projectLinks(collections.links) } : input.profile;
      const media = input.media ?? current.media;
      const site = input.site ?? current.site;
      const entranceCover = coverForSave(current, input);
      const next: Draft = { schemaVersion: entranceCover === undefined ? 1 : 2, revision: randomUUID(), profile,
        ...(site ? { site } : {}), ...(collections ? { collections } : {}), ...(media ? { media } : {}),
        ...(entranceCover !== undefined ? { entranceCover } : {}) };
      if (!draftSchema.safeParse(next).success || Buffer.byteLength(JSON.stringify(next)) > MAX_DRAFT_BYTES) return { ok: false as const, invalid: true as const };
      const mediaError = await verifyMedia?.(next);
      if (mediaError) return { ok: false as const, mediaError };
      await timeline.record(current, 'save');
      if (!await writeDraft(directory, 'draft.previous.json', current)) {
        throw new Error('Unable to confirm the previous draft backup.');
      }
      const durable = await writeDraft(directory, 'draft.json', next);
      return { ok: true as const, draft: next, durable };
    });
  }

  async function findBackup(stored: StoredDraft) {
    let backup: unknown;
    try {
      if (stored.rollback !== undefined) {
        backup = stored.rollback;
      } else {
        backup = await readDraft(join(directory, 'draft.previous.json'));
        if (backup === null) return { status: 'missing' as const };
      }
    } catch (error) {
      if (error instanceof InvalidDraft || error instanceof UnsafeDraft) return { status: 'invalid' as const };
      throw error;
    }
    const parsed = draftSchema.safeParse(backup);
    if (!parsed.success) return { status: 'invalid' as const };
    if (parsed.data.revision === stored.revision) return { status: 'current' as const };
    return { status: 'available' as const, draft: parsed.data };
  }

  async function install(current: Draft, source: Draft, newRevision = randomUUID()) {
    const next: Draft = { ...source, revision: newRevision };
    if (Buffer.byteLength(JSON.stringify(next)) > MAX_DRAFT_BYTES) return { ok: false as const, invalid: true as const };
    const mediaError = await verifyMedia?.(next);
    if (mediaError) return { ok: false as const, mediaError };
    await timeline.record(current, 'restore');
    // Keep the selected safety snapshot intact until the live commit succeeds.
    const primarySafety = await recoverFile(safetyNames[0]);
    const safetyName = primarySafety.draft?.revision === source.revision ? safetyNames[1] : safetyNames[0];
    try {
      await readDraft(join(directory, safetyName));
    } catch (error) {
      if (!(error instanceof InvalidDraft)) throw error;
    }
    if (!await writeDraft(directory, safetyName, current)) throw new Error('Unable to confirm the restore safety copy.');
    const durable = await writeDraft(directory, 'draft.json', { ...next, rollback: current });
    return { ok: true as const, draft: next, durable };
  }

  function restore(input: RestoreDraft) {
    return serialize(async () => {
      const stored = await read();
      const current = currentDraft(stored);
      if (input.expectedRevision !== current.revision) return { ok: false as const, revision: current.revision };
      const backup = await findBackup(stored);
      if (backup.status !== 'available') return { ok: false as const, backupUnavailable: true as const };
      if (input.backupRevision !== backup.draft.revision) return { ok: false as const, revision: current.revision };
      return install(current, backup.draft);
    });
  }

  async function findRevision(stored: StoredDraft, id: string) {
    if (stored.revision === id) return currentDraft(stored);
    const saved = await timeline.read(id);
    if (saved) return saved.draft;
    const previous = await findBackup(stored);
    return previous.status === 'available' && previous.draft.revision === id ? previous.draft : undefined;
  }

  function restoreRevision(expected: string, revision: string) {
    return serialize(async () => {
      const stored = await read();
      const current = currentDraft(stored);
      if (current.revision !== expected) return { ok: false as const, revision: current.revision };
      const source = await findRevision(stored, revision);
      if (!source || source.revision === current.revision) return { ok: false as const, backupUnavailable: true as const };
      return install(current, source);
    });
  }

  function importDraft(expected: string, source: Draft, newRevision: ReturnType<typeof randomUUID>) {
    return serialize(async () => {
      const current = currentDraft(await read());
      if (current.revision !== expected) return { ok: false as const, revision: current.revision };
      return install(current, source, newRevision);
    });
  }

  function recoverTransactionBaseline(before: string) {
    return serialize(async () => {
      await verifyPrivateDirectory(directory);
      let primary: StoredDraft | null = null;
      try { primary = await readDraft(join(directory, 'draft.json')); }
      catch (error) { if (!(error instanceof InvalidDraft)) throw error; }
      if (primary) return primary.revision;
      // Only the journal's immutable pre-transaction checkpoint can repair the primary.
      const saved = await timeline.read(before);
      if (!saved || saved.draft.revision !== before) throw new Error('Studio cannot verify the private backup baseline.');
      if (!await writeDraft(directory, 'draft.json', saved.draft)) throw new Error('Studio could not confirm the recovered draft baseline.');
      return saved.draft.revision;
    });
  }

  function backup() {
    return serialize(async () => {
      const result = await findBackup(await read());
      return result.status === 'available'
        ? { status: result.status, revision: result.draft.revision }
        : { status: result.status };
    });
  }

  return {
    read: () => serialize(async () => currentDraft(await read())), save, backup, restore, restoreRevision, importDraft, recoverTransactionBaseline,
    revision: (id: string) => serialize(async () => findRevision(await read(), id)),
    history: (before?: string) => serialize(async () => {
      const stored = await read();
      const page = await timeline.list(before);
      const previous = await findBackup(stored);
      return { ...page, current: stored.revision, previous: previous.status === 'available' ? previous.draft.revision : undefined };
    }),
    compare: (before: string, after: string) => serialize(async () => {
      const stored = await read();
      const old = await findRevision(stored, before);
      const next = await findRevision(stored, after);
      return old && next ? compareDrafts(old, next) : undefined;
    }),
    checkpoint: (expected: string, reason: 'candidate' | 'restore' = 'candidate') => serialize(async () => {
      const current = currentDraft(await read());
      if (expected !== current.revision) return false;
      await timeline.record(current, reason);
      return true;
    }),
  };
}
