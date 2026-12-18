import type { PublicPortfolio } from './portfolio.ts';
import type { SiteCopy } from './site-copy.ts';
import type { ArtworkItem, CuratorProfile } from '../types/gallery.ts';

export const PUBLIC_CONTENT_VERSION = 2;

export type PublicContent = (
  | { schemaVersion: 1; entranceCover?: never }
  | { schemaVersion: typeof PUBLIC_CONTENT_VERSION; entranceCover: ArtworkItem | null }
) & {
  profile: CuratorProfile;
  site?: SiteCopy;
  portfolio?: PublicPortfolio;
  artworks: ArtworkItem[];
};
