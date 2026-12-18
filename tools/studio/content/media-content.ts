import { z } from 'zod';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { digestSchema } from '../media/records.ts';

const text = z.string().max(12000);
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const optionalText = text.optional();

export const mediaUseSchema = z.strictObject({ id: digestSchema, alt: text.optional() });

const assetSchema = z.strictObject({
  id: digestSchema, contentId: digestSchema, label: z.string().max(160),
  alt: text, archived: z.boolean(),
});

const artworkSchema = z.strictObject({
  id: identifier, legacyId: identifier.optional(), legacySource: z.literal('sanctuary').optional(), image: mediaUseSchema.optional(),
  title: z.string().trim().min(1).max(160), subtitle: text, description: text,
  catalogNumber: z.string().max(160), categoryBadge: z.string().max(160), createdAt: z.string().max(160),
  category: z.enum(['ai-art', 'photography']),
  frameVariant: z.enum(['hero-museum', 'salon-compact', 'collector-mat']),
  aspectRatio: z.enum(['3:4', '4:5', '1:1', '16:9', '3:2', '2:3']),
  spatialLayout: z.strictObject({
    colSpan: z.enum(['compact', 'medium', 'wide', 'hero']),
    offsetY: z.enum(['none', 'up-sm', 'down-sm', 'down-md']), depthLayer: z.literal([1, 2, 3]),
  }).optional(),
  order: z.int().nonnegative(), archived: z.boolean(), public: z.boolean(),
  featuredInEntrance: z.boolean(), featuredInAtrium: z.boolean(),
  aiMeta: z.strictObject({
    generator: optionalText, model: optionalText, themeTag: optionalText, aspectSpec: optionalText,
    prompt: optionalText, negativePrompt: optionalText, publicPromptVisible: z.boolean().optional(),
    seed: z.union([z.number(), text]).optional(), steps: z.int().positive().optional(), cfgScale: z.number().optional(),
    sampler: optionalText, generatedAt: optionalText, curatorNote: optionalText,
  }).optional(),
  photoMeta: z.strictObject({
    capturedAt: optionalText, location: optionalText, story: optionalText, camera: optionalText, lens: optionalText,
    focalLength: optionalText, aperture: optionalText, shutterSpeed: optionalText, iso: z.union([z.number(), text]).optional(),
    lensOrFocal: optionalText, photographerNote: optionalText,
  }).optional(),
});

export const entranceCoverDraftSchema = artworkSchema.pick({
  title: true, subtitle: true, description: true, catalogNumber: true, categoryBadge: true, createdAt: true,
  category: true, frameVariant: true, aspectRatio: true, aiMeta: true, photoMeta: true,
}).extend({
  alt: text, dominantTint: z.string().regex(/^#[0-9a-f]{6}$/iu).optional(), placeholderNote: optionalText,
  source: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('asset'), id: digestSchema }),
    z.strictObject({ kind: z.literal('sanctuary') }),
  ]),
});
export type EntranceCoverDraft = z.infer<typeof entranceCoverDraftSchema>;

export const mediaDraftSchema = z.strictObject({
  assets: z.array(assetSchema).max(500),
  avatar: mediaUseSchema.optional(),
  artworks: z.array(artworkSchema).max(250),
}).superRefine((value, context) => {
  for (const field of ['assets', 'artworks'] as const) {
    const ids = new Set<string>();
    value[field].forEach(({ id }, index) => {
      if (ids.has(id)) context.addIssue({ code: 'custom', path: [field, index, 'id'], message: 'Duplicate identifier.' });
      ids.add(id);
    });
  }
});
export type ManagedAsset = z.infer<typeof assetSchema>;
export type MediaUse = z.infer<typeof mediaUseSchema>;
export type ArtworkDraft = z.infer<typeof artworkSchema>;
export type MediaDraft = z.infer<typeof mediaDraftSchema>;
interface ProjectMedia { id: string; title: string; cover?: MediaUse; screenshots?: MediaUse[] }

export function originalArtworks(artworks: ArtworkItem[]): ArtworkDraft[] {
  const lastOrder = artworks.reduce((last, item) => Math.max(last, item.order ?? -1), -1);
  let nextOrder = Math.min(Number.MAX_SAFE_INTEGER, lastOrder + 1);
  return artworks.map((work) => ({
    id: work.id, legacyId: work.id, title: work.title, subtitle: work.subtitle, description: work.description,
    catalogNumber: work.catalogNumber, categoryBadge: work.categoryBadge, createdAt: work.createdAt,
    category: work.category, frameVariant: work.frameVariant, aspectRatio: work.aspectRatio,
    spatialLayout: work.spatialLayout, order: work.order ?? Math.min(nextOrder++, Number.MAX_SAFE_INTEGER), archived: false, public: work.published !== false,
    featuredInEntrance: work.featuredInEntrance ?? false, featuredInAtrium: work.featuredInAtrium ?? false,
    aiMeta: work.aiMeta, photoMeta: work.photoMeta,
  }));
}

export function catalogue(physical: string[], overrides: ManagedAsset[]): ManagedAsset[] {
  const managed = new Map(overrides.map((asset) => [asset.id, asset]));
  return physical.map((id) => managed.get(id) ?? { id, contentId: id, label: id.slice(0, 12), alt: '', archived: false });
}

export function references(media: MediaDraft | undefined, projects: ProjectMedia[], cover?: EntranceCoverDraft | null) {
  const rows: { id: string; owner: string; kind: 'avatar' | 'cover' | 'screenshot' | 'artwork' | 'entranceCover' }[] = [];
  if (cover?.source.kind === 'asset') rows.push({ id: cover.source.id, kind: 'entranceCover', owner: cover.title });
  if (media?.avatar) rows.push({ id: media.avatar.id, kind: 'avatar', owner: '' });
  for (const project of projects) {
    if (project.cover) rows.push({ id: project.cover.id, kind: 'cover', owner: project.title });
    for (const image of project.screenshots ?? []) rows.push({ id: image.id, kind: 'screenshot', owner: project.title });
  }
  for (const art of media?.artworks ?? []) {
    if (art.image) rows.push({ id: art.image.id, kind: 'artwork', owner: art.title });
  }
  return rows;
}

export function mediaProblem(media: MediaDraft | undefined, projects: ProjectMedia[], physical: string[], legacy: Set<string>, cover?: EntranceCoverDraft | null) {
  const idSet = new Set(physical);
  const managed = new Map(media?.assets.map((asset) => [asset.id, asset]));
  for (const asset of managed.values()) {
    if (!idSet.has(asset.id) || !idSet.has(asset.contentId)) return 'missing-image';
  }
  for (const ref of references(media, projects, cover)) {
    if (!idSet.has(ref.id)) return 'missing-image';
    if (managed.get(ref.id)?.archived) return 'asset-in-use';
  }
  for (const work of media?.artworks ?? []) {
    if (cover !== undefined && work.id === 'entrance-cover') return 'reserved-cover-id';
    if (work.legacySource && (work.id !== 'ai-01' || work.legacyId !== work.id)) return 'missing-image';
    if (work.legacyId && (work.legacyId !== work.id || (!legacy.has(work.legacyId) && work.legacySource !== 'sanctuary'))) return 'missing-image';
    if (work.public && !work.archived && !work.image && !work.legacyId) return 'missing-image';
  }
  return undefined;
}
