import { randomUUID } from 'node:crypto';
import { open, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { artworkSchema } from '../content/validate-public-content.ts';
import { verifyPrivateDirectory } from '../server/workspace.ts';
import { readRegular } from './transaction.ts';

// Retain original public artwork references so a withdrawn legacy item can still be restored.
export async function legacyArtworks(directory: string, current: ArtworkItem[], remember: boolean) {
  await verifyPrivateDirectory(directory);
  const path = join(directory, 'legacy-artworks.json');
  const contents = await readRegular(path, 16 * 1024 * 1024);
  const entries = contents ? z.array(artworkSchema).max(1000).parse(JSON.parse(contents.toString('utf8'))) : [];
  const items = new Map<string, ArtworkItem>(entries.map((item) => [item.id, item]));
  for (const item of current) if (item.published !== false && !items.has(item.id)) items.set(item.id, item);
  const updated = [...items.values()];
  if (!remember || updated.length === entries.length) return updated;
  if (updated.length > 1000) throw new Error('公开作品的原始引用记录超过容量。');
  const temp = path + '.' + randomUUID();
  try {
    const file = await open(temp, 'wx', 0o600);
    try {
      await file.writeFile(JSON.stringify(updated));
      await file.sync();
    } finally { await file.close(); }
    await rename(temp, path);
    const parent = await open(directory, 'r');
    try { await parent.sync(); } finally { await parent.close(); }
  } finally { await rm(temp, { force: true }); }
  return updated;
}
