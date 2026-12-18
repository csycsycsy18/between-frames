import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, mkdir, mkdtemp, open, readdir, rename, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { hasCode, verifyPrivateDirectory } from '../server/workspace.ts';
import { readPrivateFile } from '../server/draft-history.ts';
import { MediaImportError } from './errors.ts';
import { formatFromExtension, maxConcurrentImports, maxFileBytes, type ImageFormat } from './limits.ts';
import { digestSchema, imageResultSchema, mediaRecordSchema, type ImageResult, type MediaRecord } from './records.ts';

export type MediaProcessor = (directory: string, format: ImageFormat, signal: AbortSignal) => Promise<ImageResult>;

function signature(bytes: Buffer): ImageFormat | undefined {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return undefined;
}

async function syncDirectory(directory: string) {
  const file = await open(directory, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try { await file.sync(); } finally { await file.close(); }
}

const processInWorker: MediaProcessor = async (directory, format, signal) => {
  signal.throwIfAborted();
  const child = fork(fileURLToPath(new URL('./worker.ts', import.meta.url)), [directory, format],
    { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  let result: unknown;
  let launchError: Error | undefined;
  let timedOut = false;
  child.on('error', (error) => { launchError = error; });
  child.once('message', (message) => { result = message; });
  const stopped = new Promise<number | null>((resolve) => child.once('close', resolve));
  const cancel = () => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); };
  signal.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => { timedOut = true; cancel(); }, 60_000);
  try {
    if (signal.aborted) cancel();
    const code = await stopped;
    signal.throwIfAborted();
    if (timedOut) throw new MediaImportError('timeout', 422);
    if (launchError || code !== 0) throw new MediaImportError('worker', 500);
    const candidate = result as { code?: string; asset?: unknown } | undefined;
    if (candidate?.code === 'storage') throw new MediaImportError('storage', 500);
    if (candidate?.code === 'pixels') throw new MediaImportError('pixels', 413);
    if (candidate?.code === 'unsupported') throw new MediaImportError('unsupported', 415);
    const checked = imageResultSchema.safeParse(candidate?.asset);
    if (!checked.success) throw new MediaImportError('decode', 422);
    return checked.data;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
};

async function stageOriginal(source: Readable, directory: string, extension: string, signal: AbortSignal) {
  const hash = createHash('sha256');
  const received = join(directory, 'incoming');
  const file = await open(received, 'wx', 0o600);
  let prefix = Buffer.alloc(0);
  let bytes = 0;
  const cancel = () => source.destroy();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    signal.throwIfAborted();
    for await (const chunk of source.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
      signal.throwIfAborted();
      bytes += chunk.length;
      if (bytes > maxFileBytes) throw new MediaImportError('size', 413);
      if (prefix.length < 12) prefix = Buffer.concat([prefix, chunk.subarray(0, 12 - prefix.length)]);
      hash.update(chunk);
      await file.writeFile(chunk);
    }
    signal.throwIfAborted();
    await file.sync();
  } finally {
    signal.removeEventListener('abort', cancel);
    await file.close();
  }
  const format = signature(prefix);
  if (!format) throw new MediaImportError('unsupported', 415);
  if (extension && formatFromExtension(extension) !== format) throw new MediaImportError('extension', 415);
  await rename(received, join(directory, 'original.' + format));
  return { bytes, id: hash.digest('hex'), format };
}

async function readRecord(directory: string, id: string) {
  await verifyPrivateDirectory(directory);
  const file = await open(join(directory, 'asset.json'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = await file.stat();
    if (!info.isFile() || info.nlink !== 1 || (info.mode & 0o077) !== 0 || info.uid !== process.getuid?.() || info.size > 4096) {
      throw new MediaImportError('storage', 500);
    }
    const asset = mediaRecordSchema.parse(JSON.parse(await file.readFile('utf8')));
    if (asset.id !== id) throw new MediaImportError('storage', 500);
    for (const [name, bytes] of [
      ['original.' + asset.format, asset.bytes], ['display.webp', asset.display.bytes], ['full.webp', asset.full.bytes],
    ] as const) {
      const stored = await lstat(join(directory, name));
      if (!stored.isFile() || stored.nlink !== 1 || stored.uid !== process.getuid?.() ||
          (stored.mode & 0o077) !== 0 || stored.size !== bytes) throw new MediaImportError('storage', 500);
    }
    return asset;
  } finally { await file.close(); }
}

const markerName = '.studio-media-staging';

async function markStaging(directory: string) {
  const file = await open(join(directory, markerName), 'wx', 0o600);
  try {
    await file.writeFile(basename(directory));
    await file.sync();
  } finally { await file.close(); }
  await syncDirectory(directory);
}

async function recoverStaging(root: string) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^\.incoming-[a-zA-Z0-9]{6}$/.test(entry.name)) continue;
    const directory = join(root, entry.name);
    try {
      await verifyPrivateDirectory(directory);
      const marker = await open(join(directory, markerName), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      let owned = false;
      try {
        const info = await marker.stat();
        owned = info.isFile() && info.nlink === 1 && info.uid === process.getuid?.() &&
          (info.mode & 0o077) === 0 && info.size === entry.name.length && await marker.readFile('utf8') === entry.name;
      } finally { await marker.close(); }
      if (owned) await rm(directory, { recursive: true, force: true });
    } catch (error) {
      if (!hasCode(error, 'ENOENT')) console.error('Unable to verify or remove an old Studio media staging directory.');
    }
  }
}

export function createMediaLibrary(storageDirectory: string, processImage: MediaProcessor = processInWorker) {
  const root = join(storageDirectory, 'media');
  let active = 0;
  let exclusive = false;
  let ready: Promise<void> | undefined;

  async function initialize() {
    await verifyPrivateDirectory(storageDirectory);
    try { await mkdir(root, { mode: 0o700 }); }
    catch (error) { if (!hasCode(error, 'EEXIST')) throw error; }
    await verifyPrivateDirectory(root);
    await syncDirectory(storageDirectory);
    await recoverStaging(root);
    await syncDirectory(root);
  }

  const prepare = () => ready ??= initialize().catch((error: unknown) => { ready = undefined; throw error; });

  async function duplicate(target: string, id: string, signal: AbortSignal) {
    const asset = await readRecord(target, id);
    await syncDirectory(root);
    signal.throwIfAborted();
    return { asset, duplicate: true };
  }

  async function importImage(source: Readable, extension: string, signal: AbortSignal) {
    if (exclusive || active >= maxConcurrentImports) throw new MediaImportError('busy', 429);
    active++;
    let staged: string | undefined;
    try {
      signal.throwIfAborted();
      await prepare();
      await verifyPrivateDirectory(root);
      staged = await mkdtemp(join(root, '.incoming-'));
      await markStaging(staged);
      const original = await stageOriginal(source, staged, extension, signal);
      const target = join(root, original.id);
      const existing = await lstat(target).catch((error: unknown) => {
        if (hasCode(error, 'ENOENT')) return undefined;
        throw error;
      });
      if (existing) return await duplicate(target, original.id, signal);
      const image = await processImage(staged, original.format, signal);
      const asset: MediaRecord = { ...image, ...original, schemaVersion: 1, importedAt: new Date().toISOString() };
      const file = await open(join(staged, 'asset.json'), 'wx', 0o600);
      try {
        await file.writeFile(JSON.stringify(asset) + '\n');
        await file.sync();
      } finally { await file.close(); }
      await syncDirectory(staged);
      await verifyPrivateDirectory(root);
      signal.throwIfAborted();
      try {
        await rename(staged, target);
        staged = undefined;
      } catch (error) {
        if (!hasCode(error, 'EEXIST') && !hasCode(error, 'ENOTEMPTY')) throw error;
        return await duplicate(target, original.id, signal);
      }
      await syncDirectory(root);
      return { asset, duplicate: false };
    } finally {
      try {
        if (staged) await rm(staged, { recursive: true, force: true }).catch(() => {
          console.error('Unable to remove an uncommitted Studio media staging directory.');
        });
      } finally { active--; }
    }
  }

  async function list() {
    await prepare();
    await verifyPrivateDirectory(root);
    const entries = await readdir(root);
    const assets = await Promise.all(entries.filter((id) => digestSchema.safeParse(id).success)
      .map((id) => readRecord(join(root, id), id)));
    return assets.sort((a, b) => b.importedAt.localeCompare(a.importedAt) || a.id.localeCompare(b.id));
  }

  async function readPart(id: string, part: 'original' | 'display' | 'full') {
    if (!digestSchema.safeParse(id).success) throw new MediaImportError('storage', 404);
    await prepare();
    await verifyPrivateDirectory(root);
    const directory = join(root, id);
    const record = await readRecord(directory, id);
    const original = part === 'original';
    const bytes = original ? record.bytes : record[part].bytes;
    const name = original ? 'original.' + record.format : part + '.webp';
    const digest = original ? record.id : record[part].sha256;
    const data = await readPrivateFile(join(directory, name), maxFileBytes);
    if (!data || data.length !== bytes || createHash('sha256').update(data).digest('hex') !== digest) {
      throw new MediaImportError('storage', 404);
    }
    return data;
  }

  async function withImportsPaused<T>(operation: () => Promise<T>) {
    if (exclusive || active) throw new MediaImportError('busy', 409);
    exclusive = true;
    try {
      await prepare();
      return await operation();
    } finally { exclusive = false; }
  }

  // Retain an already validated public-only cover before an editor starts modifying its draft metadata.
  async function retainPublicCopy(record: MediaRecord, read: (part: 'original' | 'display' | 'full') => Promise<Buffer>) {
    return withImportsPaused(async () => {
      await verifyPrivateDirectory(storageDirectory);
      await verifyPrivateDirectory(root);
      mediaRecordSchema.parse(record);
      const target = join(root, record.id);
      const exists = await lstat(target).catch((error: unknown) => {
        if (!hasCode(error, 'ENOENT')) throw error;
      });
      if (exists) {
        const stored = await readRecord(target, record.id);
        if (stored.display.sha256 !== record.display.sha256 || stored.full.sha256 !== record.full.sha256) {
          throw new Error('图库中的同名素材与当前公开封面不一致。');
        }
        for (const part of ['original', 'display', 'full'] as const) await readPart(record.id, part);
        return;
      }
      const stage = await mkdtemp(join(root, '.incoming-'));
      let installed = false;
      try {
        await markStaging(stage);
        for (const part of ['original', 'display', 'full'] as const) {
          const bytes = await read(part);
          const expected = part === 'original' ? record.id : record[part].sha256;
          if (bytes.length > maxFileBytes || createHash('sha256').update(bytes).digest('hex') !== expected) {
            throw new Error('公开封面图片的摘要不一致。');
          }
          const name = part === 'original' ? 'original.' + record.format : part + '.webp';
          const file = await open(join(stage, name), 'wx', 0o600);
          try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
        }
        const file = await open(join(stage, 'asset.json'), 'wx', 0o600);
        try { await file.writeFile(JSON.stringify(record) + '\n'); await file.sync(); } finally { await file.close(); }
        await readRecord(stage, record.id);
        await syncDirectory(stage);
        await rename(stage, target);
        installed = true;
        await syncDirectory(root);
      } finally { if (!installed) await rm(stage, { recursive: true, force: true }); }
    });
  }

  return {
    import: importImage, list, withImportsPaused, retainPublicCopy,
    readOriginal: (id: string) => readPart(id, 'original'),
    readVariant: (id: string, variant: 'display' | 'full') => readPart(id, variant),
    readDisplay: (id: string) => readPart(id, 'display'),
  };
}
