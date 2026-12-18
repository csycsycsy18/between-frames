import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { constants } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { lstat, mkdir, mkdtemp, open, readdir, realpath, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { digestSchema } from '../media/records.ts';
import { hasCode } from '../server/workspace.ts';

export const snapshotPath = 'src/content/public/site.json';
export const mediaPath = 'public/media/studio';
export const mediaName = /^[a-f0-9]{64}\.webp$/u;
const journalPath = '.studio-public-transaction';
const atomicHelper = fileURLToPath(new URL('./atomic-move.py', import.meta.url));
export const sum = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
export const maxCandidateBytes = 64 * 1024 * 1024;

export async function readRegular(path: string, cap = maxCandidateBytes) {
  try {
    const pathInfo = await lstat(path);
    if (!pathInfo.isFile() || pathInfo.isSymbolicLink() || await realpath(path) !== path) throw new Error('Unexpected symbolic link in a release file.');
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > cap) throw new Error('Unsafe or oversized release file.');
      const data = await file.readFile();
      if (data.length !== stat.size) throw new Error('Release file changed during read.');
      return data;
    } finally { await file.close(); }
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return null;
    throw error;
  }
}

async function requireSafeParent(root: string, name: string, create: boolean) {
  let parent = root;
  const parts = name.split('/').slice(0, -1);
  for (const part of parts) {
    parent = join(parent, part);
    if (create && (parent === join(root, 'public/media') || parent === join(root, mediaPath))) {
      try { await mkdir(parent); } catch (error) { if (!hasCode(error, 'EEXIST')) throw error; }
      await sync(dirname(parent));
    }
    const info = await lstat(parent).catch((error: unknown) => {
      if (!create && hasCode(error, 'ENOENT')) return null;
      throw error;
    });
    if (!info) return false;
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Unsafe release directory.');
  }
  return true;
}

async function sync(path: string) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try { await file.sync(); } finally { await file.close(); }
}

async function writeDurable(path: string, data: Buffer, mode: number) {
  const file = await open(path, 'wx', mode);
  try {
    await file.writeFile(data);
    await file.sync();
  } finally { await file.close(); }
}

const bindingSchema = z.strictObject({
  root: z.string(), branch: z.string().min(1), head: z.string().regex(/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u),
});
type Binding = z.infer<typeof bindingSchema>;

function verifyBinding(root: string, binding: Binding) {
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).replace(/\r?\n$/u, '');
  if (binding.root !== root || git('rev-parse', '--show-toplevel') !== root ||
      git('branch', '--show-current') !== binding.branch || git('rev-parse', 'HEAD') !== binding.head) {
    throw new Error('The interrupted public transaction belongs to another Git target.');
  }
}

const journalSchema = z.strictObject({
  version: z.literal(1),
  binding: bindingSchema,
  entries: z.array(z.strictObject({
    name: z.string().refine((name) => name === snapshotPath ||
      (name.startsWith(mediaPath + '/') && mediaName.test(name.slice(mediaPath.length + 1)))),
    before: digestSchema.nullable(), after: digestSchema.nullable(),
  })).min(1).max(1500),
}).refine((value) => new Set(value.entries.map(({ name }) => name)).size === value.entries.length);
type Journal = z.infer<typeof journalSchema>;
type Change = { name: string; before: Buffer | null; after: Buffer | null };
const digest = (data: Buffer | null) => data === null ? null : sum(data);

async function fileDigest(root: string, name: string) {
  if (!await requireSafeParent(root, name, false)) return null;
  return digest(await readRegular(join(root, name)));
}

const receiptSchema = z.strictObject({ before: digestSchema.nullable(), after: digestSchema.nullable() });

async function verifyMoves(journal: string) {
  for (const name of await readdir(journal)) {
    if (!/^move-[a-f0-9-]{36}\.json$/u.test(name)) continue;
    const receipt = await readRegular(join(journal, name), 512);
    if (!receipt) throw new Error('Public transaction move receipt is missing.');
    const { before, after } = receiptSchema.parse(JSON.parse(receipt.toString('utf8')));
    const captured = digest(await readRegular(join(journal, name.slice(0, -5) + '.data')));
    if (captured !== null && captured !== before && captured !== after) {
      throw new Error('Concurrent public edits were preserved in the transaction journal. Resolve the conflict before recovery.');
    }
  }
}

async function move(kind: 'new' | 'exchange', source: string, target: string, lock: FileHandle, binding: Binding) {
  const child = spawn('python3', [atomicHelper, kind, source, target, binding.root, binding.branch, binding.head],
    { stdio: ['ignore', 'ignore', 'ignore', lock.fd] });
  const [code] = await once(child, 'close');
  if (code !== 0) throw new Error('Atomic release file operation failed. Exit status: ' + code);
}

async function replace(root: string, journal: string, name: string, expected: string | null, bytes: Buffer | null,
  lock: FileHandle, binding: Binding) {
  const parent = await requireSafeParent(root, name, bytes !== null);
  if (!parent) {
    if (expected === null) return;
    throw new Error('A public transaction target disappeared.');
  }
  const path = join(root, name);
  const marker = join(journal, 'move-' + randomUUID());
  const staged = marker + '.data';
  if (bytes !== null) {
    await writeDurable(marker + '.staging', bytes, 0o644);
    await rename(marker + '.staging', staged);
  }
  await writeDurable(marker + '.receipt', Buffer.from(JSON.stringify({ before: expected, after: digest(bytes) })), 0o600);
  await rename(marker + '.receipt', marker + '.json');
  await sync(journal);
  if (bytes === null) {
    await move('new', path, staged, lock, binding);
  } else if (expected === null) {
    // The kernel must refuse to replace a file that another writer just created.
    await move('new', staged, path, lock, binding);
  } else {
    await move('exchange', staged, path, lock, binding);
  }
  await sync(dirname(path));
  await sync(journal);
  if (expected !== null && digest(await readRegular(staged)) !== expected) {
    throw new Error('Concurrent public edits were preserved in the transaction journal.');
  }
}

export async function pendingTransaction(root: string) {
  try {
    const path = join(root, journalPath);
    const info = await lstat(path);
    if (!info.isDirectory() || info.isSymbolicLink() || info.uid !== process.getuid?.() || (info.mode & 0o077) !== 0) {
      throw new Error('Unsafe public transaction journal.');
    }
    return path;
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return undefined;
    throw error;
  }
}

async function finish(root: string, journal: string) {
  // Rename is the commit point. A crash during cleanup leaves the committed files intact.
  const detached = join(root, '.studio-public-finished-' + randomUUID());
  await rename(journal, detached);
  await sync(root);
  await rm(detached, { recursive: true, force: true }).catch(() => {
    console.error('Could not remove a completed Studio transaction staging directory.');
  });
}

export async function recoverPublicFiles(root: string, lock: FileHandle) {
  const journal = await pendingTransaction(root);
  if (!journal) return false;
  await verifyMoves(journal);
  const manifest = await readRegular(join(journal, 'manifest.json'), 512 * 1024);
  const { entries, binding } = journalSchema.parse(JSON.parse(manifest?.toString('utf8') ?? 'null'));
  verifyBinding(root, binding);
  const rollback = await Promise.all(entries.map(async ({ name, before, after }, index) => {
    const current = await fileDigest(root, name);
    if (current !== before && current !== after) throw new Error('Public file changed outside the interrupted transaction.');
    const previous = before === null ? null : await readRegular(join(journal, String(index)));
    if (digest(previous) !== before) throw new Error('Public transaction backup failed verification.');
    return { name, previous, current, unchanged: current === before };
  }));
  // Restore old images, then the old snapshot, then remove newly introduced images.
  const rank = (entry: typeof rollback[number]) => entry.name === snapshotPath ? 1 : entry.previous === null ? 2 : 0;
  rollback.sort((a, b) => rank(a) - rank(b));
  for (const entry of rollback) {
    if (!entry.unchanged) await replace(root, journal, entry.name, entry.current, entry.previous, lock, binding);
  }
  await verifyMoves(journal);
  verifyBinding(root, binding);
  await finish(root, journal);
  return true;
}

export async function applyPublicFiles(root: string, changes: Change[], { lock, binding, afterWrite, verify }: {
  lock: FileHandle; binding: Binding; afterWrite?: (name: string) => void; verify?: () => Promise<void>;
}) {
  if (!changes.length) return;
  if (await pendingTransaction(root)) throw new Error('Recover the interrupted public transaction first.');
  verifyBinding(root, binding);
  const manifest: Journal = journalSchema.parse({ version: 1, binding, entries: changes.map(({ name, before, after }) => ({
    name, before: digest(before), after: digest(after),
  })) });
  for (const entry of manifest.entries) {
    if (await fileDigest(root, entry.name) !== entry.before) throw new Error('A targeted public file has changed.');
  }
  const stage = await mkdtemp(join(root, '.studio-public-stage-'));
  const journal = join(root, journalPath);
  try {
    for (const [index, { before }] of changes.entries()) {
      if (before !== null) await writeDurable(join(stage, String(index)), before, 0o600);
    }
    await writeDurable(join(stage, 'manifest.json'), Buffer.from(JSON.stringify(manifest)), 0o600);
    await sync(stage);
    await rename(stage, journal);
    await sync(root);
    for (const { name, before, after } of changes) {
      if (await fileDigest(root, name) !== digest(before)) throw new Error('A targeted public file changed during application.');
      await replace(root, journal, name, digest(before), after, lock, binding);
      afterWrite?.(name);
    }
    await verify?.();
    await verifyMoves(journal);
    verifyBinding(root, binding);
  } catch (error) {
    await rm(stage, { recursive: true, force: true });
    try {
      await recoverPublicFiles(root, lock);
    } catch (recovery) {
      throw new AggregateError([error, recovery], '公开写入未完成且自动恢复已停止。事务现场已保留。', { cause: recovery });
    }
    throw error;
  }
  await finish(root, journal);
}
