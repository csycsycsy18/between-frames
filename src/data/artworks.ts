import { PUBLIC_SITE_CONTENT } from '../content/public-site-content.ts';
import type {
  ArtworkCategory,
  ArtworkItem,
  ArtworkSpatialLayout,
  ColorSwatchItem,
} from '../types/gallery.ts';

// Only v1 derives its entrance from the visible collection. In v2 null clears the frame.
export const ENTRANCE_COVER = PUBLIC_SITE_CONTENT.schemaVersion === 2
  ? PUBLIC_SITE_CONTENT.entranceCover ?? null
  : undefined;

export const ARTWORKS_COLLECTION: ArtworkItem[] = PUBLIC_SITE_CONTENT.artworks;

const FALLBACK_SPATIAL_PATTERNS: readonly ArtworkSpatialLayout[] = [
  { colSpan: 'hero', offsetY: 'none', depthLayer: 1 },
  { colSpan: 'medium', offsetY: 'down-sm', depthLayer: 2 },
  { colSpan: 'compact', offsetY: 'up-sm', depthLayer: 3 },
  { colSpan: 'wide', offsetY: 'none', depthLayer: 1 },
  { colSpan: 'compact', offsetY: 'down-md', depthLayer: 2 },
  { colSpan: 'medium', offsetY: 'up-sm', depthLayer: 3 },
];

/**
 * Returns all published artworks (`published !== false`), stably sorted by `order`
 * while preserving original array declaration order when `order` is omitted or tied.
 */
export function getPublishedArtworks(
  collection: readonly ArtworkItem[] = ARTWORKS_COLLECTION
): ArtworkItem[] {
  return collection
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => item.published !== false)
    .sort((a, b) => {
      const orderA = a.item.order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.item.order ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.originalIndex - b.originalIndex;
    })
    .map(({ item }) => item);
}

export function getEntranceArtwork(
  collection: readonly ArtworkItem[] = ARTWORKS_COLLECTION
): ArtworkItem | undefined {
  const published = getPublishedArtworks(collection);
  return published.find((artwork) => artwork.featuredInEntrance) ?? published[0];
}

/** The design atelier keeps the original order of public specimens. */
export function getAtelierArtworks(
  collection: readonly ArtworkItem[] = ARTWORKS_COLLECTION
): ArtworkItem[] {
  return collection.filter((artwork) => artwork.published !== false);
}

/**
 * Returns published artworks for a specific exhibition wing (`ai-art` or `photography`),
 * stably sorted by `order` then declaration sequence.
 */
export function getPublishedArtworksByCategory(
  category: ArtworkCategory,
  collection: readonly ArtworkItem[] = ARTWORKS_COLLECTION
): ArtworkItem[] {
  return getPublishedArtworks(collection).filter(
    (item) => item.category === category
  );
}

/**
 * Resolves spatial layout parameters for any artwork.
 * If a newly added artwork omits `spatialLayout`, deterministically assigns
 * a golden-ratio asymmetric salon rhythm based on its aspect ratio and index.
 */
export function resolveArtworkSpatialLayout(
  artwork: ArtworkItem,
  indexInWing: number
): ArtworkSpatialLayout {
  if (artwork.spatialLayout) {
    return artwork.spatialLayout;
  }
  const pattern =
    FALLBACK_SPATIAL_PATTERNS[indexInWing % FALLBACK_SPATIAL_PATTERNS.length];
  if (artwork.aspectRatio === '16:9' || artwork.aspectRatio === '3:2') {
    return {
      colSpan: 'wide',
      offsetY: pattern.offsetY,
      depthLayer: pattern.depthLayer,
    };
  }
  return pattern;
}

/**
 * Formats an integer count or 1-based index with leading zero (`01`, `06`, `12`, `24`).
 */
export function formatArchiveNumber(value: number): string {
  return String(Math.max(0, value)).padStart(2, '0');
}

export const GALLERY_COLOR_SWATCHES: ColorSwatchItem[] = [
  {
    name: 'Cream White',
    token: '--bg-cream-canvas',
    hex: '#F7F3EC',
    role: '主展馆建筑基底 / 画布主背景',
    category: 'background',
    textContrast: 'dark',
  },
  {
    name: 'Warm Ivory',
    token: '--bg-warm-ivory',
    hex: '#F3EEE6',
    role: '次级空间层 / 典藏卡纸内衬',
    category: 'background',
    textContrast: 'dark',
  },
  {
    name: 'Pearl White',
    token: '--bg-pearl-surface',
    hex: '#F8F9FB',
    role: '立体画框高光面 / 悬浮毛玻璃台面',
    category: 'background',
    textContrast: 'dark',
  },
  {
    name: 'Mist Blue',
    token: '--space-mist-blue',
    hex: '#DCE7F2',
    role: '晨雾天光主辅助色 / 展厅环境光晕',
    category: 'spatial',
    textContrast: 'dark',
  },
  {
    name: 'Pale Sky Blue',
    token: '--space-pale-sky',
    hex: '#EAF2F8',
    role: '玻璃穹顶折射色 / 远景高光雾层',
    category: 'spatial',
    textContrast: 'dark',
  },
  {
    name: 'Soft Fog Blue',
    token: '--space-soft-fog',
    hex: '#C9D7E6',
    role: '空间景深轮廓 / 柔和灰蓝投影核',
    category: 'spatial',
    textContrast: 'dark',
  },
  {
    name: 'Soft Charcoal',
    token: '--text-charcoal',
    hex: '#2F3440',
    role: '主标题、画作名称与核心正文 (WCAG AAA)',
    category: 'structure',
    textContrast: 'light',
  },
  {
    name: 'Warm Gray',
    token: '--text-warm-gray',
    hex: '#5E6573',
    role: '副标题与策展导语 (WCAG AA)',
    category: 'structure',
    textContrast: 'light',
  },
  {
    name: 'Stone Subtle',
    token: '--text-stone-subtle',
    hex: '#5B6270',
    role: '铭牌元数据与小字索引 (WCAG AA >= 4.5:1)',
    category: 'structure',
    textContrast: 'light',
  },
  {
    name: 'Muted Silver Blue',
    token: '--accent-silver-blue',
    hex: '#9DB8D3',
    role: 'AI Art 展翼装饰强调色与柔和光晕',
    category: 'accent',
    textContrast: 'dark',
  },
  {
    name: 'Pale Gold Tint',
    token: '--accent-pale-gold',
    hex: '#D8C7A6',
    role: 'Photography 展翼装饰色与卡纸内口金线',
    category: 'accent',
    textContrast: 'dark',
  },
  {
    name: 'Active Gallery Ink',
    token: '--accent-active-ink',
    hex: '#3B495E',
    role: '主交互墨色与浅色背景高对比度 :focus-visible 焦点环',
    category: 'accent',
    textContrast: 'light',
  },
];
