import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { constants } from 'node:fs';
import { lstat, mkdir, open, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export function hasCode(error: unknown, code: string) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

function isWithin(parent: string, target: string) {
  const path = relative(parent, target);
  return path === '' || (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep));
}

async function ensureDirectory(path: string): Promise<void> {
  const parent = dirname(path);
  if (parent !== path) await ensureDirectory(parent);
  let info;
  try {
    info = await lstat(path);
  } catch (error) {
    if (!hasCode(error, 'ENOENT')) throw error;
    try {
      await mkdir(path, { mode: 0o700 });
    } catch (mkdirError) {
      if (!hasCode(mkdirError, 'EEXIST')) throw mkdirError;
    }
    info = await lstat(path);
  }
  if (info.isSymbolicLink()) throw new Error('Studio storage directory cannot use a symbolic link.');
  if (!info.isDirectory()) throw new Error('Studio storage requires a directory.');
}

export async function verifyPrivateDirectory(path: string) {
  const info = await lstat(path);
  if (!info.isDirectory() || info.isSymbolicLink() || await realpath(path) !== path
      || info.uid !== process.getuid?.() || (info.mode & 0o077) !== 0) {
    throw new Error('Studio storage requires a private, owned directory without symbolic links.');
  }
}

export async function prepareWorkspace(worktree: string, dataHome: string) {
  if (process.platform !== 'linux') throw new Error('Run Studio from Linux or WSL.');
  if (!isAbsolute(dataHome)) throw new Error('Studio data home must be an absolute path.');
  const root = await realpath(worktree);
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  const top = git('rev-parse', '--show-toplevel').replace(/\n$/, '');
  if (root !== await realpath(top)) throw new Error('Start Studio at the root of its Git worktree.');
  const branch = git('branch', '--show-current').trimEnd();
  const commonGitDir = await realpath(git('rev-parse', '--path-format=absolute', '--git-common-dir').replace(/\n$/, ''));
  const worktreeId = createHash('sha256').update(commonGitDir).update('\0').update(root).digest('hex');
  const storageDirectory = resolve(dataHome, 'between-frames-studio', 'workspaces', worktreeId);
  const listed = git('worktree', 'list', '--porcelain', '-z').split('\0')
    .filter((line) => line.startsWith('worktree ')).map((line) => line.slice(9));
  if ([root, commonGitDir, ...listed].some((directory) => isWithin(resolve(directory), storageDirectory))) {
    throw new Error('Studio storage must be outside Git worktrees and metadata.');
  }
  // Also reject unrelated Git checkouts containing the configured storage path.
  for (let path = storageDirectory; dirname(path) !== path; path = dirname(path)) {
    try {
      await lstat(join(path, '.git'));
      throw new Error('Studio storage must be outside Git worktrees and metadata.');
    } catch (error) {
      if (!hasCode(error, 'ENOENT')) throw error;
    }
  }
  await ensureDirectory(storageDirectory);
  await verifyPrivateDirectory(storageDirectory);

  const publicSnapshot = join(root, 'src/content/public/site.json');
  if (await realpath(publicSnapshot) !== publicSnapshot || !(await lstat(publicSnapshot)).isFile()) {
    throw new Error('Studio requires a regular public snapshot within its worktree.');
  }
  return { root, branch, storageDirectory, publicSnapshot };
}

export async function lockWorkspace(worktree: string) {
  const file = await open(worktree, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
  try {
    // flock locks the inherited open file description. Studio retains it until close or process exit.
    const child = spawn('flock', ['--nonblock', '--conflict-exit-code', '73', '3'], {
      stdio: ['ignore', 'ignore', 'ignore', file.fd],
    });
    const [code] = await once(child, 'close');
    if (code !== 0) {
      throw new Error(code === 73 ? 'Studio workspace is already open.' : 'Unable to lock the Studio workspace.');
    }
    return file;
  } catch (error) {
    await file.close();
    if (hasCode(error, 'ENOENT')) throw new Error('Studio requires the Linux flock command.', { cause: error });
    throw error;
  }
}
