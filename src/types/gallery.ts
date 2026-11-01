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
  /** Intrinsic width in pixels to lock aspect-ratio and prevent CLS */
  width: number;
  /** Intrinsic height in pixels to lock aspect-ratio and prevent CLS */
  height: number;
  /** Ambient color tint used for subtle hover aura and skeleton state */
  dominantTint: string;
}

export interface ArtworkItem {
  id: string;
  catalogNumber: string;
  title: string;
  subtitle: string;
  category: ArtworkCategory;
  categoryBadge: string;
  createdAt: string;
  aspectRatio: AspectRatioPreset;
  frameVariant: FrameVariant;
  description: string;
  /** Explicitly marks replaceable placeholder plates vs real user artworks */
  isPlaceholder: boolean;
  placeholderNote?: string;
  featuredInEntrance?: boolean;
  featuredInAtrium?: boolean;
  spatialLayout: {
    colSpan: 'compact' | 'medium' | 'wide' | 'hero';
    offsetY: 'none' | 'up-sm' | 'down-sm' | 'down-md';
    depthLayer: 1 | 2 | 3;
  };
  image: ResponsiveArtworkImage;
  aiMeta?: {
    generator: string;
    themeTag: string;
    aspectSpec: string;
  };
  photoMeta?: {
    camera?: string;
    lensOrFocal?: string;
    location?: string;
  };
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
  interests: string[];
  techStack: {
    category: string;
    items: string[];
  }[];
  links: {
    label: string;
    href: string;
    note: string;
  }[];
}
