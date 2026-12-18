import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStudio } from './studio-server.ts';
import { createVisitorPreview } from './visitor-preview.ts';

const worktree = fileURLToPath(new URL('../../../', import.meta.url));
const uiDirectory = join(worktree, "node_modules", ".studio-ui");
const dataHome = process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
const visitor = createVisitorPreview(worktree);
const portSetting = process.env.STUDIO_PORT;
try {
  if (portSetting !== undefined && !/^\d+$/.test(portSetting)) {
    throw new Error('STUDIO_PORT must be an integer from 0 to 65535.');
  }
  const studio = await startStudio({ worktree, dataHome, uiDirectory, openVisitor: visitor.open, closeVisitor: visitor.close, port: portSetting === undefined ? 4317 : Number(portSetting) });
  console.log('Between Frames Studio: ' + (process.env.STUDIO_HOSTED === '1' ? studio.origin : studio.launchUrl));
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    try {
      await studio.close();
    } catch {
      console.error('Studio could not close its workspace service cleanly.');
      process.exitCode = 1;
    }
    try {
      await visitor.close();
    } catch {
      console.error('The local visitor preview could not finish closing or cleaning up.');
      process.exitCode = 1;
      stopping = false;
    }
  }
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Studio could not start.');
  process.exitCode = 1;
}
