import { projectEntranceCover } from './entrance-cover.ts';
import type { FileHandle } from 'node:fs/promises';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import type { createMediaLibrary } from '../media/library.ts';
import { isolated, runCommand, scanDist, snapshotBytes, type Step } from './build.ts';
import {
  contentState, exportCandidate, importCandidate, mediaUrl, privateValues, projectDraft, publicImages, publishedRecords, sameBase,
  type Candidate, type ContentState, type Draft,
} from './candidate.ts';
import { servePrivatePreview } from './private-preview.ts';
import { applyPublicFiles, mediaPath, pendingTransaction, snapshotPath, sum } from './transaction.ts';

export class ReleaseError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Difference = { path: string; kind: 'added' | 'removed' | 'changed'; before?: unknown; after?: unknown };
export type CandidateReport = { id: string; base: Candidate['base']; changes: Difference[]; mediaBytes: number; coverPromptVisible: boolean };
export type CheckReport = { passed: boolean; steps: Step[] };
type Inspection = Awaited<ReturnType<typeof inspect>>;
type Library = ReturnType<typeof createMediaLibrary>;

function difference(path: string, before: unknown, after: unknown): Difference {
  return { path, kind: before === undefined ? 'added' : after === undefined ? 'removed' : 'changed', before, after };
}

async function requireBase(root: string, candidate: Candidate) {
  const current = await contentState(root);
  if (!sameBase(current.base, candidate.base)) throw new ReleaseError(409, '目标工作树、分支、HEAD、构建输入或公开文件已变化。请重新生成候选。');
  return current;
}

function describe(base: ContentState, candidate: Candidate, payload: string): CandidateReport {
  const previous = publishedRecords(base.snapshot);
  const next = publishedRecords(candidate.snapshot);
  const changes: Difference[] = [];
  for (const key of new Set([...previous.keys(), ...next.keys()])) {
    const before = previous.get(key);
    const after = next.get(key);
    if (JSON.stringify(before) !== JSON.stringify(after)) changes.push(difference(key, before, after));
  }
  for (const name of new Set([...base.media.keys(), ...candidate.media.keys()])) {
    if (base.media.has(name) && candidate.media.has(name)) continue;
    const before = base.media.get(name);
    const after = candidate.media.get(name);
    changes.push(difference(mediaPath + '/' + name, before && { bytes: before.length, sha256: sum(before) },
      after && { bytes: after.length, sha256: sum(after) }));
  }
  const mediaBytes = [...candidate.media.values()].reduce((total, bytes) => total + bytes.length, 0);
  return { id: sum(payload), base: candidate.base, changes, mediaBytes,
    coverPromptVisible: candidate.snapshot.entranceCover?.aiMeta?.publicPromptVisible === true };
}

async function inspect(root: string, candidate: Candidate, draft: Draft, library: Library, legacy: Candidate['snapshot']['artworks'], revision?: string) {
  const target = await requireBase(root, candidate);
  const build = await isolated(candidate, root);
  try {
    candidate.snapshot = build.snapshot;
    const privacy = await privacyInputs(candidate, draft, library, target, legacy);
    rejectPrivateCandidate(candidate, privacy);
    const payload = exportCandidate(candidate);
    return { candidate, payload, report: describe(target, candidate, payload), revision, checked: false };
  } finally { await build.close(); }
}

async function buildVisitor(root: string, outDir?: string, lock?: FileHandle) {
  return await runCommand(root, 'Build', process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build',
    ...(outDir ? ['--outDir', outDir] : [])], undefined, lock);
}

async function privacyInputs(candidate: Candidate, draft: Draft, library: Library, target: ContentState, legacy: Candidate['snapshot']['artworks']) {
  const approved = new Set(publicImages({ ...target.snapshot, entranceCover: undefined }).map(({ path }) => path)
    .filter((path) => path.startsWith(mediaUrl)).map((path) => path.slice(mediaUrl.length, -5)));
  const records = new Map((await library.list()).map((record) => [record.id, record]));
  const assets = new Map(draft.media?.assets.map((asset) => [asset.id, asset]));
  const eligible = ({ public: visible, archived }: { public: boolean; archived: boolean }) => visible && !archived;
  function approve(id: string, full: boolean) {
    const asset = assets.get(id);
    const record = records.get(asset?.contentId ?? id);
    if (!records.has(id) || !record || asset?.archived) return;
    approved.add(record.display.sha256);
    if (full) approved.add(record.full.sha256);
  }
  const originals = new Map(legacy.map((item) => [item.id, item]));
  for (const work of draft.media?.artworks.filter(eligible) ?? []) {
    if (work.image) approve(work.image.id, true);
    else if (work.legacyId === work.id) {
      const artwork = originals.get(work.id);
      if (!artwork) continue;
      for (const { path } of publicImages({ ...target.snapshot, artworks: [artwork], portfolio: undefined, entranceCover: undefined })) {
        if (path.startsWith(mediaUrl)) approved.add(path.slice(mediaUrl.length, -5));
      }
    }
  }
  for (const project of draft.collections?.projects.filter(eligible) ?? []) {
    if (project.cover) approve(project.cover.id, false);
    for (const screenshot of project.screenshots ?? []) approve(screenshot.id, false);
  }

  const cover = projectEntranceCover(draft.entranceCover, target.snapshot.entranceCover, (id) => {
    const asset = assets.get(id);
    const record = records.get(asset?.contentId ?? id);
    if (!records.has(id) || !record || asset?.archived) throw new ReleaseError(409, '首页封面的素材许可已失效。');
    approve(id, true);
    return { record, alt: asset?.alt };
  });
  if (cover) {
    for (const { path } of publicImages({ ...target.snapshot, artworks: [], portfolio: undefined, entranceCover: cover })) {
      if (path.startsWith(mediaUrl)) approved.add(path.slice(mediaUrl.length, -5));
    }
  }
  const hashes = new Set<string>();
  for (const { id, display, full } of records.values()) {
    hashes.add(id);
    for (const { sha256 } of [display, full]) if (!candidate.media.has(sha256 + '.webp')) hashes.add(sha256);
  }
  const projects = new Set((draft.collections
    ? draft.collections.projects.filter(eligible)
    : target.snapshot.portfolio?.projects ?? []).map(({ id }) => id));
  const experiences = new Set((draft.collections
    ? draft.collections.experiences.filter(eligible)
    : target.snapshot.portfolio?.experiences ?? []).map(({ id }) => id));
  const visibleWorks = draft.media ? draft.media.artworks.filter(eligible) : target.snapshot.artworks;
  const artworks = new Set(visibleWorks.map(({ id }) => id));
  const prompts = new Map(visibleWorks.flatMap(({ id, aiMeta }) =>
    aiMeta?.publicPromptVisible === true ? [[id, { prompt: aiMeta.prompt, negativePrompt: aiMeta.negativePrompt }] as const] : []));
  return { cover, markers: privateValues(draft, cover), hashes, approved, projects, experiences, artworks, prompts };
}

function rejectPrivateCandidate(candidate: Candidate, { cover, markers, hashes, approved, projects, experiences, artworks, prompts }: Awaited<ReturnType<typeof privacyInputs>>) {
  if (JSON.stringify(candidate.snapshot.entranceCover) !== JSON.stringify(cover)) {
    throw new ReleaseError(409, '候选中的独立首页封面与当前公开许可不同，请重新生成候选。');
  }
  for (const project of candidate.snapshot.portfolio?.projects ?? []) {
    if (!projects.has(project.id)) throw new ReleaseError(409, '候选中有项目的公开许可已失效，请重新生成。');
  }
  for (const experience of candidate.snapshot.portfolio?.experiences ?? []) {
    if (!experiences.has(experience.id)) throw new ReleaseError(409, '候选中有经历的公开许可已失效，请重新生成。');
  }
  for (const { id, aiMeta } of candidate.snapshot.artworks) {
    if (!artworks.has(id)) throw new ReleaseError(409, '候选中有作品的公开许可已失效，请重新生成。');
    if (aiMeta?.prompt === undefined && aiMeta?.negativePrompt === undefined) continue;
    const approved = prompts.get(id);
    if (!approved || (aiMeta.prompt !== undefined && aiMeta.prompt !== approved.prompt) ||
        (aiMeta.negativePrompt !== undefined && aiMeta.negativePrompt !== approved.negativePrompt)) {
      throw new ReleaseError(409, '候选中有作品 Prompt 的公开许可已失效，请重新生成。');
    }
  }
  const snapshot = JSON.stringify(candidate.snapshot);
  for (const marker of markers) {
    if (snapshot.includes(JSON.stringify(marker))) throw new Error('公开候选包含当前草稿的私有内容。');
  }
  for (const name of candidate.media.keys()) {
    if (hashes.has(name.slice(0, -5)) || !approved.has(name.slice(0, -5))) {
      throw new Error('公开候选包含原图或未经草稿和公开基线许可的派生图。');
    }
  }
}

async function privacyStep(directory: string, candidate: Candidate, { markers, hashes }: Awaited<ReturnType<typeof privacyInputs>>): Promise<Step> {
  try {
    return { name: 'dist 隐私检查', code: 0, output: await scanDist(directory, candidate, markers, hashes) };
  } catch (error) {
    return { name: 'dist 隐私检查', code: 1, output: error instanceof Error ? error.message : '静态产物隐私检查失败。' };
  }
}

export async function checkCandidate(root: string, candidate: Candidate, draft: Draft, library: Library, legacy: Candidate['snapshot']['artworks'] = []): Promise<CheckReport> {
  const target = await requireBase(root, candidate);
  const build = await isolated(candidate, root);
  try {
    const approvedCandidate = { ...candidate, snapshot: build.snapshot };
    const privacy = await privacyInputs(approvedCandidate, draft, library, target, legacy);
    rejectPrivateCandidate(approvedCandidate, privacy);
    const [types, lint, visitor, audit] = await Promise.all([
      runCommand(build.directory, 'TypeScript', process.execPath, [join(build.directory, 'node_modules/typescript/bin/tsc'), '-b', '--pretty', 'false']),
      runCommand(build.directory, 'Lint', process.execPath, [join(build.directory, 'node_modules/eslint/bin/eslint.js'), '.']),
      buildVisitor(build.directory),
      runCommand(build.directory, 'Audit', 'npm', ['audit', '--omit=dev', '--fetch-retries=0', '--fetch-timeout=20000'], 25_000),
    ]);
    const results = [types, lint, visitor, audit, visitor.code === 0 ? await privacyStep(build.directory, approvedCandidate, privacy) :
      { name: 'dist 隐私检查', code: null, output: '构建失败，未扫描静态产物。' }];
    await requireBase(root, candidate);
    return { passed: results.every(({ code }) => code === 0), steps: results };
  } finally { await build.close(); }
}

export function createRelease(root: string, lock: FileHandle, readDraft: () => Promise<Draft>, library: Library,
  legacy: Candidate['snapshot']['artworks'], openPublic?: () => Promise<string>, closePublic?: () => Promise<void>, retainLegacy?: (artworks: Candidate['snapshot']['artworks']) => Promise<unknown>,
  checkpoint?: (revision: string) => Promise<boolean>) {
  let queued = Promise.resolve();
  let inspection: Inspection | undefined;
  let preview: (() => Promise<void>) | undefined;

  function serialize<T>(action: () => Promise<T>) {
    const operation = queued.then(action);
    queued = operation.then(() => {}, () => {});
    return operation;
  }

  async function getDraft(input: unknown) {
    const parsed = z.strictObject({ revision: z.union([z.literal('0'), z.uuid()]) }).safeParse(input);
    if (!parsed.success) throw new ReleaseError(400, '需要有效的草稿修订号。');
    const draft = await readDraft();
    if (draft.revision !== parsed.data.revision) throw new ReleaseError(409, '草稿已更新。请读取最新修订。');
    return draft;
  }

  function selected(input: unknown) {
    const parsed = z.strictObject({ id: z.string() }).safeParse(input);
    if (!parsed.success || !inspection || parsed.data.id !== inspection.report.id) {
      throw new ReleaseError(409, '候选已变更，请重新生成或导入。');
    }
    return inspection;
  }

  async function saveApplication(item: Inspection, draft: Draft) {
    const current = await requireBase(root, item.candidate);
    if (!current.base.branch || ['master', 'main'].includes(current.base.branch)) {
      throw new ReleaseError(409, '请在专用 Studio 分支应用候选。');
    }
    const candidate = item.candidate;
    const writes = [...candidate.media].filter(([name]) => !current.media.has(name))
      .map(([name, after]) => ({ name: mediaPath + '/' + name, before: null as Buffer | null, after: after as Buffer | null }));
    const changed = JSON.stringify(current.snapshot) !== JSON.stringify(candidate.snapshot);
    if (changed) writes.push({ name: snapshotPath, before: current.snapshotBytes, after: snapshotBytes(candidate.snapshot) });
    for (const [name, before] of current.media) {
      if (!candidate.media.has(name)) writes.push({ name: mediaPath + '/' + name, before, after: null });
    }
    const privacy = await privacyInputs(candidate, draft, library, current, legacy);
    rejectPrivateCandidate(candidate, privacy);
    await retainLegacy?.(current.snapshot.artworks);
    await closePublic?.();
    await requireBase(root, candidate);
    const binding = { root: candidate.base.root, branch: candidate.base.branch, head: candidate.base.head };
    const verify = async () => {
      const directory = await mkdtemp(join(tmpdir(), 'studio-applied-'));
      try {
        const result = await buildVisitor(root, join(directory, 'dist'), lock);
        if (result.code !== 0) throw new Error('应用后的访客构建失败。');
        const scan = await privacyStep(directory, candidate, privacy);
        if (scan.code !== 0) throw new Error(scan.output);
        const applied = await contentState(root);
        if (applied.base.root !== candidate.base.root || applied.base.branch !== candidate.base.branch ||
            applied.base.head !== candidate.base.head || applied.base.inputs !== candidate.base.inputs ||
            applied.base.publicFiles !== sum(JSON.stringify([
              sum(changed ? snapshotBytes(candidate.snapshot) : current.snapshotBytes), ...[...candidate.media.keys()].sort(),
            ]))) throw new Error('应用后复核发现目标变化。');
      } finally { await rm(directory, { recursive: true, force: true }); }
    };
    await applyPublicFiles(root, writes, { lock, binding, verify });
  }

  return {
    withDraftWrite: serialize,
    export: (id: string) => serialize(async () => {
      const item = selected({ id });
      const draft = await readDraft();
      if (item.revision && item.revision !== draft.revision) throw new ReleaseError(409, '生成候选后草稿已更新。请重新生成候选。');
      const current = await requireBase(root, item.candidate);
      rejectPrivateCandidate(item.candidate, await privacyInputs(item.candidate, draft, library, current, legacy));
      return item.payload;
    }),
    public: () => serialize(async () => {
      if (!openPublic) throw new ReleaseError(404, '当前公开版预览不可用。');
      if (await pendingTransaction(root)) throw new ReleaseError(409, '需要恢复未完成的公开事务。');
      return { url: await openPublic() };
    }),
    post: (action: string, input: unknown) => serialize(async () => {
      if (await pendingTransaction(root)) throw new ReleaseError(409, '需要重启 Studio 恢复未完成的公开事务。');
      switch (action) {
        case 'preview': {
          const draft = await getDraft(input);
          const base = await contentState(root);
          const candidate = await projectDraft(base, draft, library, true, legacy);
          const build = await isolated(candidate, root);
          try {
            const result = await buildVisitor(build.directory);
            if (result.code !== 0) throw new Error('私有预览的访客构建失败。');
            await requireBase(root, candidate);
            await preview?.();
            const server = await servePrivatePreview(build.directory, draft.revision);
            preview = async () => { await server.close(); await build.close(); };
            return { url: server.url, revision: draft.revision };
          } catch (error) {
            await build.close();
            throw error;
          }
        }
        case 'prepare': {
          const draft = await getDraft(input);
          if (checkpoint && !await checkpoint(draft.revision)) throw new ReleaseError(409, '草稿已更新，请重新生成候选。');
          inspection = await inspect(root, await projectDraft(await contentState(root), draft, library, false, legacy), draft, library, legacy, draft.revision);
          return inspection.report;
        }
        case 'import':
          inspection = await inspect(root, importCandidate(input), await readDraft(), library, legacy);
          return inspection.report;
        case 'check': {
          const item = selected(input);
          item.checked = false;
          const draft = await readDraft();
          if (item.revision && item.revision !== draft.revision) throw new ReleaseError(409, '生成候选后草稿已更新。请重新生成候选。');
          const report = await checkCandidate(root, item.candidate, draft, library, legacy);
          item.checked = report.passed;
          return report;
        }
        case 'apply': {
          const item = selected(input);
          if (!item.checked || !item.report.changes.length) throw new ReleaseError(409, '只有通过检查且有公开差异的候选可以应用。');
          const draft = await readDraft();
          if (item.revision && item.revision !== draft.revision) throw new ReleaseError(409, '生成候选后草稿已更新。请重新生成候选。');
          item.checked = false;
          if (checkpoint && !await checkpoint(draft.revision)) throw new ReleaseError(409, '草稿已更新，请重新检查候选。');
          await saveApplication(item, draft);
          inspection = undefined;
          return { applied: true, id: item.report.id };
        }
        default:
          throw new ReleaseError(404, '未知的候选操作。');
      }
    }),
    close: () => serialize(async () => {
      const cleanup = await Promise.allSettled([preview?.(), closePublic?.()]);
      preview = undefined;
      const errors = cleanup.flatMap((result) => result.status === 'rejected' ? [result.reason as unknown] : []);
      if (errors.length) throw new AggregateError(errors, 'A Studio preview could not close cleanly.');
    }),
  };
}
