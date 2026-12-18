import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lockWorkspace } from '../server/workspace.ts';
import { pendingTransaction } from './transaction.ts';

const root = await realpath(fileURLToPath(new URL('../../../', import.meta.url)));
const lock = process.platform === 'linux' ? await lockWorkspace(root) : undefined;
try {
  if (await pendingTransaction(root)) throw new Error('An interrupted Studio transaction needs recovery before building.');
  for (const [script, ...args] of [
    ['node_modules/typescript/bin/tsc', '-b'],
    ['node_modules/vite/bin/vite.js', 'build', ...process.argv.slice(2)],
  ]) {
    const child = spawn(process.execPath, [join(root, script), ...args], { cwd: root, stdio: ['inherit', 'inherit', 'inherit', ...(lock ? [lock.fd] : [])] });
    const [code] = await once(child, 'close');
    if (code !== 0) { process.exitCode = typeof code === 'number' ? code : 1; break; }
  }
} finally { await lock?.close(); }
