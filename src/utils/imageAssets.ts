import { ARTWORK_CATEGORIES, type ArtworkItem } from '../types/gallery.ts';

export function resolveArtworkAlt(artwork: ArtworkItem): string {
  return artwork.image.alt?.trim() || [artwork.title, artwork.subtitle].filter(Boolean).join(' — ');
}

const preloadedImageUrls = new Set<string>();

/**
 * Silently preloads an image URL once in the browser cache.
 */
export function preloadImageUrl(url: string | undefined): void {
  if (!url || typeof window === 'undefined' || preloadedImageUrls.has(url)) {
    return;
  }
  preloadedImageUrls.add(url);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = url;
}

/**
 * Preloads the full-resolution image of the active artwork as well as
 * its immediate previous and next neighbors in the current navigation sequence.
 */
export function preloadArtworkNeighbors(
  artworks: readonly ArtworkItem[],
  activeId: string | null
): void {
  if (!activeId || artworks.length === 0) {
    return;
  }
  const currentIndex = artworks.findIndex((item) => item.id === activeId);
  if (currentIndex === -1) {
    return;
  }

  const current = artworks[currentIndex];
  preloadImageUrl(current?.image.full ?? current?.image.display);

  if (artworks.length > 1) {
    const prevIndex = (currentIndex - 1 + artworks.length) % artworks.length;
    const nextIndex = (currentIndex + 1) % artworks.length;
    preloadImageUrl(artworks[prevIndex]?.image.full);
    preloadImageUrl(artworks[nextIndex]?.image.full);
  }
}

export interface ArchiveFieldRow {
  label: string;
  value: string;
}

export interface ResolvedArtworkArchive {
  isAiArt: boolean;
  hasDetailedMeta: boolean;
  /** Technical parameter key-value rows (only real/present fields, never fabricated) */
  specRows: ArchiveFieldRow[];
  /** Primary narrative text (Photography story, AI curator note, or artwork description) */
  primaryNarrative: string;
  primaryNarrativeLabel: string;
  /** Optional secondary field note */
  secondaryNote?: string;
  secondaryNoteLabel?: string;
  /** NovelAI positive prompt if publicly disclosed */
  publicPrompt?: string;
  /** NovelAI negative prompt if publicly disclosed */
  publicNegativePrompt?: string;
  /** True when prompt disclosure is explicitly restricted by the curator */
  isPromptRestricted: boolean;
  /** True when the item is a sample placeholder */
  isPlaceholder: boolean;
}

/**
 * Extracts structured, zero-fabrication archival metadata for both the
 * ArtworkFrame 3D backface card and the ArtworkViewer archive panel.
 */
export function resolveArtworkArchive(
  artwork: ArtworkItem
): ResolvedArtworkArchive {
  const isAiArt = artwork.category === ARTWORK_CATEGORIES.AI_ART;
  const specRows: ArchiveFieldRow[] = [];

  if (isAiArt && artwork.aiMeta) {
    const meta = artwork.aiMeta;
    if (meta.model) {
      specRows.push({ label: 'Model', value: meta.model });
    } else if (meta.generator) {
      specRows.push({ label: 'Generator', value: meta.generator });
    }
    if (meta.themeTag) {
      specRows.push({ label: 'Theme', value: meta.themeTag });
    }
    if (meta.sampler) {
      specRows.push({ label: 'Sampler', value: meta.sampler });
    }
    if (meta.steps !== undefined) {
      specRows.push({ label: 'Steps', value: String(meta.steps) });
    }
    if (meta.cfgScale !== undefined) {
      specRows.push({ label: 'CFG Scale', value: String(meta.cfgScale) });
    }
    if (meta.seed !== undefined && meta.seed !== '') {
      specRows.push({ label: 'Seed', value: String(meta.seed) });
    }
    if (meta.aspectSpec) {
      specRows.push({ label: 'Canvas Spec', value: meta.aspectSpec });
    }
    if (meta.generatedAt) {
      specRows.push({ label: 'Generated', value: meta.generatedAt });
    }

    const isPromptRestricted = meta.publicPromptVisible === false;
    const publicPrompt =
      !isPromptRestricted && meta.prompt ? meta.prompt.trim() : undefined;
    const publicNegativePrompt =
      !isPromptRestricted && meta.negativePrompt
        ? meta.negativePrompt.trim()
        : undefined;

    const hasDetailedMeta =
      specRows.length > 0 ||
      Boolean(publicPrompt) ||
      Boolean(meta.curatorNote);

    return {
      isAiArt: true,
      hasDetailedMeta,
      specRows,
      primaryNarrative: meta.curatorNote ?? artwork.description,
      primaryNarrativeLabel: meta.curatorNote
        ? 'Curatorial & Synthesis Note'
        : 'Curatorial Description',
      secondaryNote: meta.curatorNote ? artwork.description : undefined,
      secondaryNoteLabel: meta.curatorNote ? 'Spatial Synopsis' : undefined,
      publicPrompt,
      publicNegativePrompt,
      isPromptRestricted,
      isPlaceholder: artwork.isPlaceholder,
    };
  }

  if (!isAiArt && artwork.photoMeta) {
    const meta = artwork.photoMeta;
    if (meta.capturedAt) {
      specRows.push({ label: 'Captured', value: meta.capturedAt });
    }
    if (meta.location) {
      specRows.push({ label: 'Location', value: meta.location });
    }
    if (meta.camera) {
      specRows.push({ label: 'Camera', value: meta.camera });
    }
    if (meta.lens) {
      specRows.push({ label: 'Lens', value: meta.lens });
    }
    if (meta.focalLength) {
      specRows.push({ label: 'Focal Length', value: meta.focalLength });
    }
    if (meta.aperture) {
      specRows.push({ label: 'Aperture', value: meta.aperture });
    }
    if (meta.shutterSpeed) {
      specRows.push({ label: 'Shutter', value: meta.shutterSpeed });
    }
    if (meta.iso !== undefined && meta.iso !== '') {
      specRows.push({
        label: 'ISO',
        value: String(meta.iso).startsWith('ISO')
          ? String(meta.iso)
          : `ISO ${meta.iso}`,
      });
    }
    if (specRows.length === 0 && meta.lensOrFocal) {
      specRows.push({ label: 'Exposure', value: meta.lensOrFocal });
    }

    const hasDetailedMeta =
      specRows.length > 0 ||
      Boolean(meta.story) ||
      Boolean(meta.photographerNote);

    return {
      isAiArt: false,
      hasDetailedMeta,
      specRows,
      primaryNarrative: meta.story ?? artwork.description,
      primaryNarrativeLabel: meta.story
        ? 'Story Behind the Frame'
        : 'Curatorial Description',
      secondaryNote: meta.photographerNote,
      secondaryNoteLabel: meta.photographerNote
        ? "Photographer's Field Note"
        : undefined,
      isPromptRestricted: false,
      isPlaceholder: artwork.isPlaceholder,
    };
  }

  // Graceful fallback when an artwork has no optional aiMeta or photoMeta
  specRows.push(
    { label: 'Catalog No.', value: artwork.catalogNumber },
    { label: 'Medium', value: artwork.categoryBadge },
    { label: 'Created', value: artwork.createdAt },
    {
      label: 'Proportion',
      value: `${artwork.aspectRatio} (${artwork.image.width} × ${artwork.image.height})`,
    }
  );

  return {
    isAiArt,
    hasDetailedMeta: false,
    specRows,
    primaryNarrative: artwork.description,
    primaryNarrativeLabel: 'Archival Plate Synopsis',
    isPromptRestricted: false,
    isPlaceholder: artwork.isPlaceholder,
  };
}
