import type { FileHandle } from 'node:fs/promises';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function createVisitorPreview(root: string) {
  let running: Awaited<ReturnType<typeof start>> | undefined;
  let cleanup: (() => Promise<void>) | undefined;
  let queued = Promise.resolve();

  function serialize<T>(action: () => Promise<T>) {
    const operation = queued.then(action);
    queued = operation.then(() => {}, () => {});
    return operation;
  }

  async function cleanFailedStart() {
    if (!cleanup) return;
    await cleanup();
    cleanup = undefined;
  }

  async function start(lock?: FileHandle) {
    await cleanFailedStart();
    const directory = await mkdtemp(join(tmpdir(), 'studio-visitor-'));
    cleanup = () => rm(directory, { recursive: true, force: true });
    try {
      // Vite exits its process on SIGTERM. Studio owns a separate worker and the build directory.
      const worker = fork(fileURLToPath(new URL('./visitor-preview-worker.ts', import.meta.url)),
        [root, directory], { stdio: ['ignore', 'ignore', 'ignore', 'ipc', ...(lock ? [lock.fd] : [])] });
      let workerError: Error | undefined;
      let closed = false;
      worker.on('error', (error) => { workerError = error; });
      const stopped = new Promise<void>((resolve) => worker.once('close', () => {
        closed = true;
        resolve();
      }));
      const alive = () => !closed && worker.exitCode === null && worker.signalCode === null && worker.pid !== undefined;
      const stop = async () => {
        if (alive()) worker.kill();
        const ended = await Promise.race([
          stopped.then(() => true),
          once(AbortSignal.timeout(5000), 'abort').then(() => false),
        ]);
        if (!ended) throw new Error('Visitor worker closure was not confirmed.', { cause: workerError });
      };
      const close = async () => {
        await stop();
        await rm(directory, { recursive: true, force: true });
      };
      cleanup = close;
      const [message] = await Promise.race([
        once(worker, 'message', { signal: AbortSignal.timeout(30_000) }),
        stopped.then(() => { throw new Error('Visitor preview exited during startup.'); }),
      ]);
      if (message === 'build-failed') throw new Error('The visitor build failed.');
      if (message === 'preview-failed') throw new Error('The visitor listener could not start.');
      if (typeof message !== 'string' || !/^http:\/\/127\.0\.0\.1:\d+\/$/.test(message)) {
        throw new Error('Invalid visitor preview address.');
      }
      cleanup = undefined;
      return { url: message, alive, close };
    } catch (error) {
      try {
        await cleanFailedStart();
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], 'Visitor preview startup and cleanup failed.', { cause: cleanupError });
      }
      throw error;
    }
  }

  return {
    open: (lock?: FileHandle) => serialize(async () => {
      if (running && !running.alive()) {
        await running.close();
        running = undefined;
      }
      running ??= await start(lock);
      return running.url;
    }),
    close: () => serialize(async () => {
      await running?.close();
      running = undefined;
      await cleanFailedStart();
    }),
  };
}
