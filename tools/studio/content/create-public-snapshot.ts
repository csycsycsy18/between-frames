import type { PublicPortfolio } from '../../../src/content/portfolio.ts';
import type { SiteCopy } from '../../../src/content/site-copy.ts';
import { PUBLIC_CONTENT_VERSION, type PublicContent } from '../../../src/content/types.ts';
import type { AiArtworkMeta, ArtworkItem, CuratorProfile } from '../../../src/types/gallery.ts';
import { validatePublicContent } from './validate-public-content.ts';

function pickFields<T extends object, K extends keyof T>(source: T, fields: readonly K[]): Pick<T, K> {
  return Object.fromEntries(fields
    .filter((key) => Object.hasOwn(source, key) && source[key] !== undefined)
    .map((key) => [key, source[key]])) as Pick<T, K>;
}

function publicProfile(profile: CuratorProfile): CuratorProfile {
  return {
    ...pickFields(profile, ['siteTitle', 'tagline', 'introLead', 'curatorName', 'curatorRole', 'philosophy', 'dualPracticeEssay']),
    interests: [...profile.interests],
    techStack: profile.techStack.map((group) => ({
      ...pickFields(group, ['category']),
      items: [...group.items],
    })),
    links: profile.links.map((link) => pickFields(link, ['label', 'href', 'note', 'isPlaceholder'])),
  };
}

function publicAiMetadata(metadata: AiArtworkMeta): AiArtworkMeta {
  const fields = pickFields(metadata, [
    'generator', 'model', 'themeTag', 'aspectSpec', 'publicPromptVisible',
    'seed', 'steps', 'sampler', 'cfgScale', 'generatedAt', 'curatorNote',
  ]);
  return metadata.publicPromptVisible === true
    ? { ...fields, ...pickFields(metadata, ['prompt', 'negativePrompt']) }
    : fields;
}

function publicArtwork(artwork: ArtworkItem): ArtworkItem {
  const result: ArtworkItem = {
    ...pickFields(artwork, [
      'id', 'catalogNumber', 'title', 'subtitle', 'category', 'categoryBadge',
      'published', 'order', 'createdAt', 'aspectRatio', 'frameVariant', 'description',
      'isPlaceholder', 'placeholderNote', 'featuredInEntrance', 'featuredInAtrium',
    ]),
    image: pickFields(artwork.image, ['display', 'full', 'srcSet', 'width', 'height', 'dominantTint', 'alt']),
  };
  if (artwork.spatialLayout) {
    result.spatialLayout = pickFields(artwork.spatialLayout, ['colSpan', 'offsetY', 'depthLayer']);
  }
  if (artwork.aiMeta) result.aiMeta = publicAiMetadata(artwork.aiMeta);
  if (artwork.photoMeta) {
    result.photoMeta = pickFields(artwork.photoMeta, [
      'capturedAt', 'location', 'story', 'camera', 'lens', 'focalLength', 'aperture',
      'shutterSpeed', 'iso', 'lensOrFocal', 'photographerNote',
    ]);
  }
  return result;
}

export function createPublicSnapshot(
  profile: CuratorProfile,
  artworks: readonly ArtworkItem[],
  publicDirectory: string,
  site?: SiteCopy,
  portfolio?: PublicPortfolio,
  entranceCover?: ArtworkItem | null,
): PublicContent {
  const result = validatePublicContent({
    schemaVersion: entranceCover === undefined ? 1 : PUBLIC_CONTENT_VERSION,
    ...(entranceCover === undefined ? {} : { entranceCover: entranceCover && publicArtwork(entranceCover) }),
    profile: publicProfile(profile),
    ...(site ? { site } : {}),
    ...(portfolio ? { portfolio } : {}),
    artworks: artworks.filter(({ published }) => published !== false).map(publicArtwork),
  }, publicDirectory);

  if (!result.ok) {
    const issues = result.issues.map(({ path, message }) => `${path}: ${message}`).join('\n');
    throw new Error(`Cannot create public content snapshot:\n${issues}`);
  }
  return result.content;
}
