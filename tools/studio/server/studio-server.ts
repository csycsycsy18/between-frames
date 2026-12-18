import { previewLink, servePreview } from './hosted-preview.ts';
import { authorized, hosted } from './cloud-access.ts';
import { materializeCoverBackup, publishedCover, retainableCover } from './cover-backup.ts';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import { BackupError, maxBackupBytes } from './backup-archive.ts';
import { createPrivateBackup } from './private-backup.ts';
import { revisionSchema } from './draft-history.ts';
import type { FileHandle } from 'node:fs/promises';
import { legacyArtworks } from '../release/legacy-images.ts';
import { isApprovedStaticMedia } from '../release/build.ts';
import { createRelease, ReleaseError } from '../release/service.ts';
import { maxCandidateBytes, readRegular, sum, recoverPublicFiles } from '../release/transaction.ts';
import { defaultSiteCopy } from '../../../src/content/site-copy.ts';
import { siteCopySchema } from '../content/site-copy-schema.ts';
import { createMediaLibrary } from '../media/library.ts';
import { MediaImportError } from '../media/errors.ts';
import { maxFileBytes } from '../media/limits.ts';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { originalArtworks, mediaProblem } from '../content/media-content.ts';
import { artworkSchema, profileSchema, publicEntranceCoverSchema } from '../content/validate-public-content.ts';
import { createDraftStore, restoreDraftSchema, saveDraftSchema } from './draft-store.ts';
import { hasCode, lockWorkspace, prepareWorkspace } from './workspace.ts';

interface StudioOptions {
  worktree: string;
  dataHome: string;
  port?: number;
  uiDirectory?: string;
  openVisitor?: (lock: FileHandle) => Promise<string>;
  closeVisitor?: () => Promise<void>;
}

const address = '127.0.0.1';
const maxBodyBytes = 256 * 1024;
function json(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function requestBody(request: IncomingMessage, limit = maxBodyBytes) {
  if (Number(request.headers['content-length']) > limit) return { status: 413 } as const;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) return { status: 413 } as const;
    chunks.push(chunk);
  }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return { value };
  } catch {
    return { status: 400 } as const;
  }
}

export async function startStudio({ worktree, dataHome, uiDirectory, openVisitor, closeVisitor, port = 4317 }: StudioOptions) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Studio port must be an integer from 0 to 65535.');
  const workspace = await prepareWorkspace(worktree, dataHome);
  const lock = await lockWorkspace(workspace.root);
  try {
    await recoverPublicFiles(workspace.root, lock);
  } catch (error) {
    await lock.close();
    throw error;
  }
  // Seed from the existing public profile. Drafts are always written to the private store.
  type Baseline = { profile?: unknown; artworks?: unknown; site?: unknown; schemaVersion?: unknown; entranceCover?: unknown };
  const readBaseline = async (): Promise<Baseline> => JSON.parse(await readFile(workspace.publicSnapshot, 'utf8'));
  let snapshot: Baseline;
  try {
    snapshot = await readBaseline();
  } catch {
    await lock.close();
    throw new Error('The public snapshot could not be read as JSON.');
  }
  try { publishedCover(snapshot); } catch (error) { await lock.close(); throw error; }
  const seed = profileSchema.safeParse(snapshot?.profile);
  if (!seed.success) { await lock.close(); throw new Error('The public snapshot profile is invalid.'); }

  const publicWorks = (items: unknown) => Array.isArray(items) ? items.flatMap((item: unknown) => {
    const parsed = artworkSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  }) : [];
  const works = publicWorks(snapshot.artworks);
  let originals: Awaited<ReturnType<typeof legacyArtworks>>;
  try {
    originals = await legacyArtworks(workspace.storageDirectory, works, false);
  } catch (error) {
    await lock.close();
    throw error;
  }
  const legacy = new Set(originals.map(({ id }) => id));

  const publicSite = siteCopySchema.safeParse(snapshot?.site ?? defaultSiteCopy);
  if (!publicSite.success) { await lock.close(); throw new Error('The public site copy is invalid.'); }
  const media = createMediaLibrary(workspace.storageDirectory);
  const store = createDraftStore(workspace.storageDirectory, seed.data, async (draft) => {
    const projects = draft.collections?.projects ?? [];
    if (!draft.entranceCover && !draft.media && !projects.some((project) => project.cover || project.screenshots?.length)) return undefined;
    const physical = (await media.list()).map(({ id }) => id);
    return mediaProblem(draft.media, projects, physical, legacy, draft.entranceCover);
  });
  const privateBackup = createPrivateBackup(workspace.storageDirectory, store, media, legacy,
    (draft) => materializeCoverBackup(workspace.root, media, draft), async () => {
      const baseline = await readBaseline();
      return { artworks: publicWorks(baseline.artworks), site: siteCopySchema.parse(baseline.site ?? defaultSiteCopy), entranceCover: publishedCover(baseline) };
    });
  const release = createRelease(workspace.root, lock, store.read, media, originals, openVisitor && (() => openVisitor(lock)), closeVisitor,
    (items) => legacyArtworks(workspace.storageDirectory, items, true), async (revision) => {
      await assertDraftWritable();
      return store.checkpoint(revision);
    });
  const token = randomBytes(32).toString('hex');
  const secret = Buffer.from(token);
  const pass = randomBytes(32).toString('hex');
  const activation = Buffer.from(pass);
  let activationExpires = Date.now() + 15 * 60_000;
  const match = (provided: unknown, expected: Buffer) =>
    typeof provided === 'string' && Buffer.byteLength(provided) === expected.length &&
    timingSafeEqual(Buffer.from(provided), expected);
  const pending = new Set<Promise<void>>();
  let origin = '';
  let host = '';
  let closing: Promise<void> | undefined;
  const server = createServer({ headersTimeout: 5000, requestTimeout: 15 * 60_000 }, (request, response) => {
    const operation = handleRequest(request, response).catch((error: unknown) => {
      if (response.destroyed) return;
      if (!response.headersSent) {
        if (error instanceof BackupError) json(response, error.status, { error: error.message });
        else json(response, 500, { error: 'Studio could not read or write the private draft.' });
      }
      else response.destroy();
    });
    pending.add(operation);
    void operation.finally(() => pending.delete(operation));
  });

  async function handleRequest(request: IncomingMessage, response: ServerResponse) {
    response.setHeader('Connection', 'close');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    if (request.socket.remoteAddress !== address || request.headers.host !== host) {
      return json(response, 421, { error: 'Use the exact Studio loopback address.' });
    }

    if (hosted && !await authorized(request.headers['cf-access-jwt-assertion'])) {
      return json(response, 401, { error: 'Cloudflare Access required.' });
    }
    const requestOrigin = request.headers.origin;
    const fetchSite = request.headers['sec-fetch-site'];
    if (requestOrigin !== undefined && requestOrigin !== origin) {
      return json(response, 403, { error: 'Origin refused.' });
    }
    if (hosted && request.url?.startsWith('/preview/')) {
      servePreview(request, response);
      return;
    }
    if (request.method === 'GET' && request.url === '/' && (hosted || fetchSite === undefined || fetchSite === 'none' || fetchSite === 'same-origin')) {
      if (uiDirectory) {
        const html = await readFile(join(uiDirectory, 'index.html'));
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        response.end(html);
        return;
      }
      const items = [
        ['Worktree', workspace.root], ['Branch', workspace.branch || 'detached HEAD'],
        ['Private storage', workspace.storageDirectory], ['Public candidate target', workspace.publicSnapshot],
      ].map(([label, value]) => '<dt>' + label + '</dt><dd><code>' + escapeHtml(value) + '</code></dd>').join('');
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Between Frames Studio</title><h1>Between Frames Studio</h1><dl>' + items + '</dl></html>');
      return;
    }
    if (uiDirectory && request.method === 'GET' && (fetchSite === undefined || fetchSite === 'same-origin')) {
      const filenames = {
        '/studio-assets/studio.js': ['studio.js', 'text/javascript; charset=utf-8'],
        '/studio-assets/studio.css': ['studio.css', 'text/css; charset=utf-8'],
      } as const;
      const route = request.url;
      if (route === '/studio-assets/studio.js' || route === '/studio-assets/studio.css') {
        const [filename, type] = filenames[route];
        const bytes = await readFile(join(uiDirectory, filename));
        response.writeHead(200, { 'Content-Type': type });
        response.end(bytes);
        return;
      }
    }
    if ((fetchSite !== undefined && fetchSite !== 'same-origin') || request.headers['x-studio-request'] !== '1') {
      return json(response, 403, { error: 'Same-origin Studio request required.' });
    }
    if (request.method === 'POST' && request.url === '/api/session') {
      if (requestOrigin !== origin) return json(response, 403, { error: 'Exact Studio Origin required.' });
      if (Date.now() >= activationExpires || !match(request.headers['x-studio-activation'], activation)) {
        return json(response, 401, { error: 'Use a fresh Studio startup link.' });
      }
      activationExpires = 0;
      return json(response, 200, { token });
    }
    if (hosted && request.method === 'GET' && request.url === '/api/session') {
      return json(response, 200, { token });
    }
    if (!match(request.headers['x-studio-session'], secret)) {
      return json(response, 401, { error: 'Studio session required.' });
    }
    if (request.method === 'GET' && request.url === '/api/session') return json(response, 200, { token });
    if (request.method !== 'GET' && await privateBackup.needsRecovery()) {
      return json(response, 409, { error: '需要重启 Studio 完成上一次私有备份恢复。' });
    }
    if (request.url?.startsWith('/api/history')) {
      const path = new URL(request.url, origin);
      const action = path.pathname;
      try {
        if (request.method === 'GET' && action === '/api/history') {
          const before = path.searchParams.get('before');
          if (before !== null && !revisionSchema.safeParse(before).success) throw new BackupError('历史位置无效。', 400);
          return json(response, 200, await store.history(before ?? undefined));
        }
        if (request.method === 'GET' && action === '/api/history/private-backup') {
          const revision = revisionSchema.safeParse(path.searchParams.get('revision'));
          if (!revision.success) throw new BackupError('请选择要备份的修订。', 400);
          const archive = await release.withDraftWrite(() => privateBackup.download(revision.data));
          if (!archive) throw new BackupError('备份修订不可用。', 404);
          response.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': archive.length,
            'Content-Disposition': 'attachment; filename="between-frames-private.bfs-backup"' });
          await pipeline(Readable.from(archive.bytes), response);
          return;
        }
        if (request.method !== 'POST') throw new BackupError('该操作需要 POST。', 405);
        if (requestOrigin !== origin) throw new BackupError('需要 Studio 同源请求。', 403);
        if (request.headers['content-encoding'] !== undefined) throw new BackupError('需要未压缩的输入。', 415);
        if (action === '/api/history/private-backup/stage') {
          if (request.headers['content-type'] !== 'application/octet-stream') throw new BackupError('请选择私有备份文件。', 415);
          if (Number(request.headers['content-length']) > maxBackupBytes) throw new BackupError('备份超过容量上限。', 413);
          request.setTimeout(30_000, () => { if (!request.complete) request.destroy(); });
          const report = await privateBackup.stage(request);
          request.setTimeout(0);
          return json(response, 200, report);
        }
        if (request.headers['content-type'] !== 'application/json') throw new BackupError('需要 JSON 请求。', 415);
        const body = await requestBody(request);
        if (body.status) throw new BackupError('JSON 无效或超过容量。', body.status);
        if (action === '/api/history/compare') {
          const input = z.strictObject({ before: revisionSchema, after: revisionSchema }).safeParse(body.value);
          if (!input.success) throw new BackupError('请选择两个有效修订。', 400);
          const changes = await store.compare(input.data.before, input.data.after);
          if (!changes) throw new BackupError('所选修订不可用。', 404);
          return json(response, 200, { changes });
        }
        if (action === '/api/history/private-backup/apply') {
          const input = z.strictObject({ id: z.uuid(), expectedRevision: revisionSchema }).safeParse(body.value);
          if (!input.success) throw new BackupError('请先审查私有备份差异。', 400);
          const result = await withDraftMutation(() => privateBackup.apply(input.data.id, input.data.expectedRevision));
          return historyRestoreReply(response, result);
        }
        if (action === '/api/history/restore') {
          const input = z.strictObject({ revision: revisionSchema, expectedRevision: revisionSchema }).safeParse(body.value);
          if (!input.success) throw new BackupError('请选择恢复修订。', 400);
          const result = await withDraftMutation(() => store.restoreRevision(input.data.expectedRevision, input.data.revision));
          return historyRestoreReply(response, result);
        }
        throw new BackupError('历史端点不可用。', 404);
      } catch (error) {
        if (response.destroyed) return;
        if (response.headersSent) { response.destroy(); return; }
        if (error instanceof BackupError) return json(response, error.status, { error: error.message });
        if (error instanceof MediaImportError && error.code === 'busy') return json(response, 409, { error: '请等待素材导入完成后再恢复。' });
        return json(response, 500, { error: '私有历史操作未确认。请读取当前修订，或重启 Studio 核对恢复状态。' });
      }
    }
    if (request.url?.startsWith('/api/release/')) {
      const route = new URL(request.url, origin);
      const action = route.pathname.slice('/api/release/'.length);
      try {
        if (request.method === 'GET' && action === 'export') {
          const payload = await release.export(route.searchParams.get('id') ?? '');
          response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8',
            'Content-Disposition': 'attachment; filename="between-frames-candidate.json"' });
          response.end(payload);
          return;
        }
        if (request.method !== 'POST') return json(response, 405, { error: '该操作需要 POST。' });
        if (requestOrigin !== origin) return json(response, 403, { error: '需要 Studio 同源请求。' });
        if (request.headers['content-type'] !== 'application/json' || request.headers['content-encoding'] !== undefined) {
          return json(response, 415, { error: '需要未压缩的 JSON。' });
        }
        const body = await requestBody(request, action === 'import' ? maxCandidateBytes : maxBodyBytes);
        if (body.status) return json(response, body.status, { error: 'JSON 无效或超过容量。' });
        if (action === 'public') return json(response, 200, await release.public().then(result => hosted ? previewLink(result, 'visitor') : result));
        const result = await release.post(action, body.value);
        return json(response, 200, hosted && action === 'preview' ? previewLink(result, 'draft') : result);
      } catch (error) {
        return json(response, error instanceof ReleaseError || error instanceof BackupError ? error.status : 422,
          { error: error instanceof Error ? error.message : '候选操作失败。' });
      }
    }
    const legacyThumbnail = request.method === 'GET' && /^\/api\/workspace\/artwork-thumbnail\/([a-zA-Z0-9_-]{1,80})$/u.exec(request.url ?? '');
    if (legacyThumbnail) {
      const current = publicWorks((await readBaseline()).artworks);
      const item = current.find(({ id }) => id === legacyThumbnail[1]) ?? originals.find(({ id }) => id === legacyThumbnail[1]);
      const path = item?.image.display;
      const managed = path && /^\/media\/studio\/([0-9a-f]{64})\.webp$/u.exec(path);
      if (!path || (!managed && !/^\/artworks\/placeholders\/[a-zA-Z0-9_-]+\.svg$/u.test(path))) {
        return json(response, 404, { error: '旧版首页作品图片不可用。' });
      }
      const data = await readRegular(join(workspace.root, 'public', path.slice(1)), maxFileBytes);
      if (!data || !(managed ? sum(data) === managed[1] : isApprovedStaticMedia(path.slice(1), sum(data)))) {
        return json(response, 404, { error: '旧版首页作品图片不可用。' });
      }
      response.writeHead(200, { 'Content-Type': managed ? 'image/webp' : 'image/svg+xml' });
      response.end(data);
      return;
    }
    if (request.method === 'GET' && request.url === '/api/workspace/entrance-cover/display') {
      const cover = publishedCover(await readBaseline());
      if (!cover || cover.isPlaceholder) return json(response, 404, { error: '当前公开封面没有图库缩略图。' });
      const name = cover.image.display.slice('/media/studio/'.length);
      const data = await readRegular(join(workspace.root, 'public/media/studio', name), maxFileBytes);
      if (!data || sum(data) + '.webp' !== name) return json(response, 422, { error: '公开封面图片已变化。' });
      response.writeHead(200, { 'Content-Type': 'image/webp' });
      response.end(data);
      return;
    }
    if (request.method === 'POST' && request.url === '/api/workspace/entrance-cover/materialize') {
      if (requestOrigin !== origin) return json(response, 403, { error: '需要 Studio 同源请求。' });
      if (request.headers['content-type'] !== 'application/json' || request.headers['content-encoding'] !== undefined) {
        return json(response, 415, { error: '请选择有效的当前公开封面。' });
      }
      const body = await requestBody(request);
      if (body.status) return json(response, body.status, { error: '请求内容无效。' });
      const input = z.strictObject({ expectedRevision: revisionSchema, legacyId: z.literal('ai-01').optional() }).safeParse(body.value);
      if (!input.success) return json(response, 400, { error: '请选择当前修订。' });
      return withDraftMutation(async () => {
        const draft = await store.read();
        if (draft.revision !== input.data.expectedRevision || (!input.data.legacyId && draft.entranceCover !== undefined)) {
          return json(response, 409, { error: '当前草稿已变化，请读取最新修订。' });
        }
        const oldWork = draft.media?.artworks.find((item) => item.id === 'ai-01');
        if (input.data.legacyId && draft.media && (!oldWork || oldWork.archived || oldWork.image)) {
          return json(response, 409, { error: 'ai-01 的馆藏状态已变化。' });
        }
        const original = input.data.legacyId && (publicWorks((await readBaseline()).artworks).find((item) => item.id === 'ai-01') ??
          originals.find((item) => item.id === 'ai-01'));
        if (input.data.legacyId && !original) return json(response, 409, { error: '旧作品的公开图片不可用。' });
        const portable = original ? await retainableCover(workspace.root, media, draft, publicEntranceCoverSchema.parse({
          ...original, id: 'entrance-cover', image: { ...original.image, alt: original.image.alt || original.title },
        })) : await materializeCoverBackup(workspace.root, media, draft);
        if (!portable.draft.entranceCover) return json(response, 409, { error: '当前没有可编辑的公开封面。' });
        for (const extra of portable.extraMedia ?? []) await media.retainPublicCopy(extra.record, extra.read);
        const source = portable.draft.entranceCover.source;
        const sourceContentId = source.kind === 'asset'
          ? draft.media?.assets.find((asset) => asset.id === source.id)?.contentId ?? source.id : undefined;
        return json(response, 200, { cover: portable.draft.entranceCover, sourceContentId, records: await media.list() });
      });
    }
    if (request.method === 'GET' && request.url === '/api/workspace') {
      const current = await readBaseline();
      const collection = publicWorks(current.artworks);
      return json(response, 200, { ...workspace, publishedArtworkCount: collection.length, artworkDrafts: originalArtworks(collection),
        siteCopy: siteCopySchema.parse(current.site ?? defaultSiteCopy),
        legacyAi01: collection.find(({ id }) => id === 'ai-01') ?? originals.find(({ id }) => id === 'ai-01'), entranceCover: publishedCover(current) });
    }
    if (request.method === 'GET' && request.url === '/api/media') {
      return json(response, 200, await media.list());
    }
    const display = request.method === 'GET' &&
      /^\/api\/media\/(content\/)?([a-f0-9]{64})\/display$/.exec(request.url ?? '');
    if (display) {
      try {
        const id = display[2];
        const asset = display[1] ? undefined : (await store.read()).media?.assets.find((item) => item.id === id);
        if (asset?.archived) return json(response, 404, { error: 'The private derivative is unavailable.' });
        const data = await media.readDisplay(asset?.contentId ?? id);
        response.writeHead(200, { 'Content-Type': 'image/webp' });
        response.end(data);
        return;
      } catch {
        return json(response, 404, { error: 'The private derivative is unavailable.' });
      }
    }
    if (request.method === 'POST' && request.url === '/api/media/import') {
      if (requestOrigin !== origin) return json(response, 403, { error: 'Exact Studio Origin required.' });
      if (request.headers['content-type'] !== 'application/octet-stream' || request.headers['content-encoding'] !== undefined) {
        return json(response, 415, { code: 'unsupported' });
      }
      if (Number(request.headers['content-length']) > maxFileBytes) return json(response, 413, { code: 'size' });
      const extension = request.headers['x-studio-media-extension'] ?? '';
      if (typeof extension !== 'string' || !/^[a-z0-9]{0,8}$/.test(extension)) {
        return json(response, 415, { code: 'extension' });
      }
      const cancellation = new AbortController();
      const abort = () => { if (!response.writableEnded) cancellation.abort(); };
      response.once('close', abort);
      try {
        return json(response, 200, await media.import(request, extension, cancellation.signal));
      } catch (error) {
        if (response.destroyed || cancellation.signal.aborted) return;
        if (error instanceof MediaImportError) return json(response, error.status, { code: error.code });
        return json(response, 500, { code: 'storage' });
      } finally {
        response.off('close', abort);
      }
    }
    if (request.method === 'GET' && request.url === '/api/backup') return json(response, 200, await store.backup());
    if (request.method === 'POST' && request.url === '/api/visitor' && openVisitor) {
      if (requestOrigin !== origin) return json(response, 403, { error: 'Exact Studio Origin required.' });
      try {
        return json(response, 200, await release.public().then(result => hosted ? previewLink(result, 'visitor') : result));
      } catch (error) {
        console.error('The local visitor site could not start.');
        if (error instanceof AggregateError) console.error('Temporary preview cleanup also failed.');
        return json(response, 503, { error: 'The local visitor site could not be built or started.' });
      }
    }
    const restoring = request.url === '/api/backup/restore';
    if (!restoring && request.url !== '/api/draft') return json(response, 404, { error: 'Studio endpoint not found.' });
    if (!restoring && request.method === 'GET') return json(response, 200, await store.read());
    if (request.method !== 'PUT') {
      response.setHeader('Allow', restoring ? 'PUT' : 'GET, PUT');
      return json(response, 405, { error: 'Unsupported Studio method.' });
    }

    if (requestOrigin !== origin) return json(response, 403, { error: 'Exact Studio Origin required for saving.' });
    if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
        request.headers['content-encoding'] !== undefined) {
      return json(response, 415, { error: 'Send an uncompressed application/json draft.' });
    }
    const body = await requestBody(request);
    if (body.status) return json(response, body.status, { error: 'Invalid JSON or draft body is too large.' });
    const parsed = (restoring ? restoreDraftSchema : saveDraftSchema).safeParse(body.value);
    if (!parsed.success) {
      return json(response, 400, {
        error: 'Invalid Studio draft fields.',
        fields: parsed.error.issues.map((issue) => issue.path.join('.')),
      });
    }
    const draftInput = parsed.data;
    const result = await withDraftMutation(async () =>
      'backupRevision' in draftInput ? store.restore(draftInput) : store.save(draftInput));
    if (!result.ok && 'mediaError' in result) return json(response, 422, { code: result.mediaError });
    if (!result.ok && 'backupUnavailable' in result) return json(response, 422, { error: 'No valid previous snapshot is available to restore.' });
    if (!result.ok && "invalid" in result) return json(response, 400, { error: 'The merged draft exceeded the collection limits.' });
    if (!result.ok) return json(response, 409, { error: 'Draft revision conflict. Read the latest draft before saving.', revision: result.revision });
    if (!result.durable) {
      return json(response, 503, {
        error: 'The new revision is visible but its disk durability could not be confirmed. Read it back before retrying.',
        revision: result.draft.revision,
      });
    }
    return json(response, 200, result.draft);
  }

  async function assertDraftWritable() {
    if (await privateBackup.needsRecovery()) throw new BackupError('需要重启 Studio 完成上一次私有备份恢复。', 409);
  }

  function withDraftMutation<T>(operation: () => Promise<T>) {
    return release.withDraftWrite(async () => {
      await assertDraftWritable();
      return operation();
    });
  }

  function historyRestoreReply(response: ServerResponse, result: Awaited<ReturnType<typeof store.restoreRevision>>) {
    if (!result.ok) {
      if ('revision' in result && result.revision) return json(response, 409, { error: '草稿修订已变化。请读取最新草稿重试。' });
      return json(response, 422, { error: '所选修订或它的素材引用无法恢复。' });
    }
    if (!result.durable) return json(response, 503, { error: '磁盘持久性未确认。请重启 Studio 后核对可读修订。', revision: result.draft.revision });
    return json(response, 200, result.draft);
  }

  function close() {
    closing ??= (async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await Promise.allSettled(pending);
      try {
        try { await privateBackup.close(); } finally { await release.close(); }
      } finally { await lock.close(); }
    })();
    return closing;
  }

  try {
    await privateBackup.recover();
    await store.read();
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, address, () => {
        server.off('error', reject);
        resolve();
      });
    });
    const bound = server.address();
    if (!bound || typeof bound === 'string') throw new Error('Studio did not bind to its loopback address.');
    host = hosted ? 'studio.csyverse.dev' : address + ':' + bound.port;
    origin = (hosted ? 'https://' : 'http://') + host;
  } catch (error) {
    await close();
    if (hasCode(error, 'EADDRINUSE')) throw new Error('Studio port is already in use. Choose another with STUDIO_PORT.', { cause: error });
    throw error;
  }
  return { origin, launchUrl: origin + '/#studio=' + pass, ...workspace, close };
}
