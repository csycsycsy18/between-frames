import { build, preview } from 'vite';

const [root, directory] = process.argv.slice(2);
if (!root || !directory || !process.send) {
  throw new Error('The Studio preview worker requires an isolated output directory.');
}

let stage = 'build-failed';
try {
  const config = { root, logLevel: 'warn' as const, build: { outDir: directory, emptyOutDir: false } };
  await build(config);
  stage = 'preview-failed';
  if (!process.connected) throw new Error('Studio closed before the visitor build completed.');

  const server = await preview({
    ...config,
    preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
  });
  const address = server.httpServer.address();
  if (!address || typeof address === 'string' || address.address !== '127.0.0.1') {
    await server.close();
    throw new Error('The visitor preview did not bind to loopback.');
  }
  process.once('disconnect', () => {
    void server.close().catch(() => { process.exitCode = 1; });
  });
  if (process.connected) process.send('http://127.0.0.1:' + address.port + '/');
  else await server.close();
} catch {
  process.exitCode = 1;
  if (process.connected) process.send(stage, () => {
    if (process.connected) process.disconnect();
  });
}
