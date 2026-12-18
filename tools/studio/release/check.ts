import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMediaLibrary } from '../media/library.ts';
import { createDraftStore } from '../server/draft-store.ts';
import { lockWorkspace, prepareWorkspace } from '../server/workspace.ts';
import { contentState, importCandidate, projectDraft } from './candidate.ts';
import { legacyArtworks } from './legacy-images.ts';
import { checkCandidate } from './service.ts';
import { pendingTransaction, readRegular } from './transaction.ts';

try {
  const [filename, extra] = process.argv.slice(2);
  if (extra) throw new Error('Usage: npm run studio:check -- [candidate.json]');
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const data = process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
  const workspace = await prepareWorkspace(root, data);
  const lock = await lockWorkspace(workspace.root);
  try {
    if (await pendingTransaction(workspace.root)) throw new Error('Restart Studio to recover the interrupted public transaction.');
    const base = await contentState(workspace.root);
    const draft = await createDraftStore(workspace.storageDirectory, base.snapshot.profile).read();
    const library = createMediaLibrary(workspace.storageDirectory);
    const originals = await legacyArtworks(workspace.storageDirectory, base.snapshot.artworks, false);
    const raw = filename && await readRegular(resolve(filename));
    if (filename && !raw) throw new Error('Candidate JSON was not found.');
    const candidate = raw ? importCandidate(JSON.parse(raw.toString('utf8'))) : await projectDraft(base, draft, library, false, originals);
    const report = await checkCandidate(workspace.root, candidate, draft, library, originals);
    for (const step of report.steps) {
      console.log(step.name + ' · ' + (step.code === null ? 'not run or interrupted' : 'exit ' + step.code));
      if (step.output) console.log(step.output.trim());
    }
    if (!report.passed) process.exitCode = 1;
  } finally { await lock.close(); }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Studio release check failed.');
  process.exitCode = 1;
}
