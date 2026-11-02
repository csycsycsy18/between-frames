export const ARTWORK_CATEGORIES = {
  AI_ART: 'ai-art',
  PHOTOGRAPHY: 'photography',
} as const;

export type ArtworkCategory =
  (typeof ARTWORK_CATEGORIES)[keyof typeof ARTWORK_CATEGORIES];

export const FRAME_VARIANTS = {
  HERO_MUSEUM: 'hero-museum',
  SALON_COMPACT: 'salon-compact',
  COLLECTOR_MAT: 'collector-mat',
} as const;

export type FrameVariant =
  (typeof FRAME_VARIANTS)[keyof typeof FRAME_VARIANTS];

export type AspectRatioPreset = '3:4' | '4:5' | '1:1' | '16:9' | '3:2' | '2:3';

export interface ResponsiveArtworkImage {
  /** Gallery display image path (WebP/AVIF or placeholder SVG) */
  display: string;
  /** High-resolution artwork viewer image path */
  full: string;
  /** Optional responsive srcSet */
  srcSet?: string;
  /** Intrinsic width in pixels to lock aspect-ratio and prevent CLS */
  width: number;
  /** Intrinsic height in pixels to lock aspect-ratio and prevent CLS */
  height: number;
  /** Ambient color tint used for subtle hover aura and skeleton state */
  dominantTint: string;
  /** Optional accessible image description override */
  alt?: string;
}

export interface ArtworkSpatialLayout {
  colSpan: 'compact' | 'medium' | 'wide' | 'hero';
  offsetY: 'none' | 'up-sm' | 'down-sm' | 'down-md';
  depthLayer: 1 | 2 | 3;
}

/**
 * NovelAI illustration back-of-frame archive & generation metadata.
 * Reserved in Batch C for Batch D 3D frame flip & fullscreen viewer inspection.
 * All non-essential fields are optional; never fabricate data for real works.
 */
export interface AiArtworkMeta {
  /** Generator suite name, e.g. "NovelAI Diffusion" */
  generator: string;
  /** Specific model checkpoint, e.g. "NAI Diffusion V4 Curated" */
  model?: string;
  /** Curatorial theme classification, e.g. "Atmospheric Architecture" */
  themeTag: string;
  /** Intrinsic dimension & aspect specification, e.g. "900 × 1200 (3:4)" */
  aspectSpec: string;
  /** Positive prompt snippet (displayed only when publicPromptVisible !== false) */
  prompt?: string;
  /** Negative prompt / undesired tags (optional) */
  negativePrompt?: string;
  /** Whether prompt/negativePrompt should be publicly rendered on the frame back (defaults to true) */
  publicPromptVisible?: boolean;
  /** Generation seed */
  seed?: string | number;
  /** Sampling steps, e.g. 28 */
  steps?: number;
  /** Sampler algorithm, e.g. "Euler Ancestral" */
  sampler?: string;
  /** Prompt guidance / CFG scale, e.g. 5.5 */
  cfgScale?: number;
  /** Timestamp or season of generation */
  generatedAt?: string;
  /** Public curatorial or post-processing note (never store private notes here) */
  curatorNote?: string;
}

/**
 * Photography back-of-frame archive, narrative & EXIF metadata.
 * Reserved in Batch C for Batch D 3D frame flip & fullscreen viewer inspection.
 * All fields are optional; never store raw GPS coordinates or private locations.
 */
export interface PhotoArtworkMeta {
  /** Capture date or time of day, e.g. "2025.11 · Dawn" */
  capturedAt?: string;
  /** Public city/region/landmark name only (never raw GPS coordinates) */
  location?: string;
  /** Background story and light observation behind the photograph */
  story?: string;
  /** Camera body model, e.g. "Digital Full-Frame" */
  camera?: string;
  /** Lens model, e.g. "FE 35mm F1.4 GM" */
  lens?: string;
  /** Focal length, e.g. "35mm" */
  focalLength?: string;
  /** Aperture setting, e.g. "f/4.0" */
  aperture?: string;
  /** Shutter speed, e.g. "1/250s" */
  shutterSpeed?: string;
  /** ISO sensitivity, e.g. "ISO 160" */
  iso?: string | number;
  /** Compact front-caption summary, e.g. "35mm · f/4.0 · 1/250s" */
  lensOrFocal?: string;
  /** Public photographer's field note */
  photographerNote?: string;
}

export interface ArtworkItem {
  /** Stable, globally unique identifier (reordering never changes id) */
  id: string;
  /** Exhibition catalog code (e.g. "ARC · I-01") */
  catalogNumber: string;
  title: string;
  subtitle: string;
  category: ArtworkCategory;
  categoryBadge: string;
  /** Publication visibility flag: defaults to true; set false to hide without deleting */
  published?: boolean;
  /** Custom display order within its wing (smaller numbers appear first) */
  order?: number;
  createdAt: string;
  aspectRatio: AspectRatioPreset;
  frameVariant: FrameVariant;
  description: string;
  /** Explicitly marks replaceable placeholder plates vs real user artworks */
  isPlaceholder: boolean;
  placeholderNote?: string;
  featuredInEntrance?: boolean;
  featuredInAtrium?: boolean;
  /** Optional spatial layout; if omitted on new entries, wing components derive a balanced layout automatically */
  spatialLayout?: ArtworkSpatialLayout;
  image: ResponsiveArtworkImage;
  aiMeta?: AiArtworkMeta;
  photoMeta?: PhotoArtworkMeta;
}

export interface ColorSwatchItem {
  name: string;
  token: string;
  hex: string;
  role: string;
  category: 'background' | 'spatial' | 'structure' | 'accent';
  textContrast: 'dark' | 'light';
}

export interface CuratorProfile {
  siteTitle: string;
  tagline: string;
  introLead: string;
  curatorName: string;
  curatorRole: string;
  philosophy: string;
  dualPracticeEssay?: string;
  interests: string[];
  techStack: {
    category: string;
    items: string[];
  }[];
  links: {
    label: string;
    href: string;
    note: string;
    isPlaceholder?: boolean;
  }[];
}
