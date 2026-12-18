import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { artworkSchema } from '../content/validate-public-content.ts';
import type { EntranceCoverDraft } from '../content/media-content.ts';
import type { MediaRecord } from '../media/records.ts';

export const sanctuaryImage: ArtworkItem['image'] = {
  display: '/artworks/placeholders/ai-sanctuary-3x4.svg', full: '/artworks/placeholders/ai-sanctuary-3x4.svg',
  width: 900, height: 1200, dominantTint: '#DCE7F2',
};

export function derivativeImage(record: MediaRecord, alt: string, dominantTint = '#555555'): ArtworkItem['image'] {
  const display = '/media/studio/' + record.display.sha256 + '.webp';
  const full = '/media/studio/' + record.full.sha256 + '.webp';
  const { width, height } = record.display;
  const srcSet = width === record.full.width || display === full ? display + ' ' + width + 'w' :
    display + ' ' + width + 'w, ' + full + ' ' + record.full.width + 'w';
  return { display, full, srcSet, width, height, alt, dominantTint };
}

export function projectEntranceCover(draft: EntranceCoverDraft | null | undefined, inherited: ArtworkItem | null | undefined,
  resolve: (id: string) => { record: MediaRecord; alt?: string }, preview = false) {
  if (draft === undefined) return inherited;
  if (draft === null) return null;
  const { source, alt, aiMeta, dominantTint, placeholderNote, ...fields } = draft;
  const asset = source.kind === 'asset' ? resolve(source.id) : undefined;
  const alternative = alt.trim() || asset?.alt?.trim() || (preview ? fields.title : '');
  if (!alternative) throw new Error('首页封面需要替代文字。');
  const image = asset ? derivativeImage(asset.record, alternative, dominantTint) : { ...sanctuaryImage, alt: alternative, dominantTint: dominantTint ?? sanctuaryImage.dominantTint };
  let metadata;
  if (aiMeta) {
    const { prompt, negativePrompt, ...publicFields } = aiMeta;
    if (!preview || (publicFields.generator && publicFields.themeTag && publicFields.aspectSpec)) {
      metadata = publicFields.publicPromptVisible === true ? { ...publicFields, prompt, negativePrompt } : publicFields;
    }
  }
  return artworkSchema.parse({ ...fields, id: 'entrance-cover', image, isPlaceholder: !asset, ...(!asset && placeholderNote ? { placeholderNote } : {}), published: true, ...(metadata ? { aiMeta: metadata } : {}) });
}
