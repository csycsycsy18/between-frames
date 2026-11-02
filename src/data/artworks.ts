import {
  ARTWORK_CATEGORIES,
  FRAME_VARIANTS,
  type ArtworkCategory,
  type ArtworkItem,
  type ArtworkSpatialLayout,
  type ColorSwatchItem,
} from '../types/gallery';

/**
 * Dynamic Curated Collection (Initial 12 Replaceable Placeholder Plates: 6 AI Art + 6 Photography).
 *
 * Collection Management Guide (No Component Code Changes Required):
 * - ADD: Append a new `ArtworkItem` object with a unique `id`. `spatialLayout` is optional (auto-derived if omitted).
 * - HIDE / UNPUBLISH: Set `published: false` on any item to hide it from all wings, counts, and navigation while keeping its record.
 * - DELETE: Remove the item object from `ARTWORKS_COLLECTION` (featured Entrance/Atrium slots automatically fall back to the first published work).
 * - REORDER: Adjust `order` (smaller numbers appear first within each wing) or reorder array entries; `id` remains stable.
 * - REPLACE PLACEHOLDER WITH REAL WORK: Put WebP/AVIF files in `public/artworks/ai-art/` or `public/artworks/photography/`,
 *   update `image.display`, `image.full`, `width`, `height`, set `isPlaceholder: false`, and provide only real `aiMeta` / `photoMeta` fields.
 * - PRIVACY & PROMPT DISCLOSURE SECURITY NOTE:
 *   `aiMeta.publicPromptVisible: false` only controls UI display in the browser; because this file is compiled into the client bundle,
 *   genuinely private prompts, unpublished personal notes, or raw GPS coordinates must NEVER be written into `src/data/artworks.ts`.
 */
export const ARTWORKS_COLLECTION: ArtworkItem[] = [
  {
    id: 'ai-01',
    catalogNumber: 'ARC · I-01',
    title: 'Sanctuary of Morning Glass',
    subtitle: '晨雾拱廊与浮光圣所',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 1,
    createdAt: '2026.03',
    aspectRatio: '3:4',
    frameVariant: FRAME_VARIANTS.HERO_MUSEUM,
    description:
      'Translucent architectural arches bathed in early morning mist, exploring weightless spatial geometry and pearl-tinted refraction.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (3:4 Portrait)',
    featuredInEntrance: true,
    spatialLayout: {
      colSpan: 'hero',
      offsetY: 'none',
      depthLayer: 1,
    },
    image: {
      display: '/artworks/placeholders/ai-sanctuary-3x4.svg',
      full: '/artworks/placeholders/ai-sanctuary-3x4.svg',
      width: 900,
      height: 1200,
      dominantTint: '#DCE7F2',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Atmospheric Architecture',
      aspectSpec: '900 × 1200 (3:4)',
      prompt:
        'architectural sanctuary, translucent frosted glass arches, morning mist blue skylight, warm cream limestone floor, soft volumetric refraction, minimalist museum atrium, serene atmosphere',
      negativePrompt:
        'dark background, neon lights, harsh contrast, cluttered furniture, oversaturated, blurry details',
      publicPromptVisible: true,
      seed: 2026031401,
      steps: 28,
      sampler: 'Euler Ancestral',
      cfgScale: 5.5,
      generatedAt: '2026.03',
      curatorNote:
        'Sample archive metadata for Batch D frame-back inspection. Replace with actual generation parameters when substituting real NovelAI work.',
    },
  },
  {
    id: 'ai-02',
    catalogNumber: 'ARC · I-02',
    title: 'Botanical Refraction No. 4',
    subtitle: '雾蓝折射中的静物标本',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 2,
    createdAt: '2026.02',
    aspectRatio: '4:5',
    frameVariant: FRAME_VARIANTS.SALON_COMPACT,
    description:
      'Layered frosted glass panes casting warm ivory and pale gold silhouettes across a suspended botanical study.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (4:5 Vertical)',
    featuredInAtrium: true,
    spatialLayout: {
      colSpan: 'medium',
      offsetY: 'down-sm',
      depthLayer: 2,
    },
    image: {
      display: '/artworks/placeholders/ai-prism-4x5.svg',
      full: '/artworks/placeholders/ai-prism-4x5.svg',
      width: 960,
      height: 1200,
      dominantTint: '#EAF2F8',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Light & Stillness',
      aspectSpec: '960 × 1200 (4:5)',
      prompt:
        'suspended botanical stem behind ribbed museum glass, pale sky refraction, warm ivory studio ground, delicate gold rim lighting, quiet editorial composition',
      negativePrompt: 'heavy shadows, dark room, artificial plastic texture',
      publicPromptVisible: true,
      seed: 2026021804,
      steps: 28,
      sampler: 'DPM++ 2M SDE',
      cfgScale: 5.0,
      generatedAt: '2026.02',
      curatorNote:
        'Explores how layered translucent planes soften organic contours into painterly silhouettes.',
    },
  },
  {
    id: 'ai-03',
    catalogNumber: 'ARC · I-03',
    title: 'Solstice Astrolabe',
    subtitle: '白昼天球仪与薄雾轨迹',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 3,
    createdAt: '2026.01',
    aspectRatio: '1:1',
    frameVariant: FRAME_VARIANTS.SALON_COMPACT,
    description:
      'Harmonic concentric orbits rendered on warm ivory vellum, balancing precision linework with soft atmospheric haze.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (1:1 Square)',
    spatialLayout: {
      colSpan: 'compact',
      offsetY: 'up-sm',
      depthLayer: 3,
    },
    image: {
      display: '/artworks/placeholders/ai-solstice-1x1.svg',
      full: '/artworks/placeholders/ai-solstice-1x1.svg',
      width: 1000,
      height: 1000,
      dominantTint: '#F3EEE6',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Celestial Geometry',
      aspectSpec: '1000 × 1000 (1:1)',
      prompt:
        'celestial astrolabe diagram on warm ivory vellum, fine silver-blue and pale gold geometric arcs, soft morning fog gradient, square archival plate',
      negativePrompt: 'dark night sky, sci-fi HUD, harsh black ink',
      publicPromptVisible: true,
      seed: 2026010912,
      steps: 26,
      sampler: 'Euler Ancestral',
      cfgScale: 6.0,
      generatedAt: '2026.01',
      curatorNote:
        'Square-format geometric equilibrium study bridging classical cartography and light-filled minimalism.',
    },
  },
  {
    id: 'ai-04',
    catalogNumber: 'ARC · I-04',
    title: 'Vesper Colonnade in Mist',
    subtitle: '长廊暮雾与浮光天穹',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 4,
    createdAt: '2025.12',
    aspectRatio: '16:9',
    frameVariant: FRAME_VARIANTS.SALON_COMPACT,
    description:
      'Wide panoramic study of three vaulted colonnades emerging from pale sky mist and warm ivory reflections.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (16:9 Panoramic)',
    spatialLayout: {
      colSpan: 'wide',
      offsetY: 'none',
      depthLayer: 1,
    },
    image: {
      display: '/artworks/placeholders/ai-vesper-16x9.svg',
      full: '/artworks/placeholders/ai-vesper-16x9.svg',
      width: 1600,
      height: 900,
      dominantTint: '#DCE7F2',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Panoramic Vaults',
      aspectSpec: '1600 × 900 (16:9)',
      prompt:
        'panoramic 16:9 architectural colonnade, three vaulted arches receding into soft mist blue horizon, mirror water reflection on cream stone, tranquil daylight',
      negativePrompt: 'crowds, text watermark, gloomy weather, heavy vignette',
      publicPromptVisible: true,
      seed: 2025122108,
      steps: 30,
      sampler: 'DPM++ 2M SDE',
      cfgScale: 5.2,
      generatedAt: '2025.12',
      curatorNote:
        'Wide-span horizontal anchor in the AI Art salon matrix, providing visual breathing room between vertical portraits.',
    },
  },
  {
    id: 'ai-05',
    catalogNumber: 'ARC · I-05',
    title: 'Cloister of Quiet Echoes',
    subtitle: '回声修道院与晨光垂线',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 5,
    createdAt: '2025.11',
    aspectRatio: '2:3',
    frameVariant: FRAME_VARIANTS.SALON_COMPACT,
    description:
      'Slender vertical arches framing an inner sanctuary of mist blue air and delicate gold geometry.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (2:3 Vertical)',
    spatialLayout: {
      colSpan: 'compact',
      offsetY: 'down-md',
      depthLayer: 2,
    },
    image: {
      display: '/artworks/placeholders/ai-cloister-2x3.svg',
      full: '/artworks/placeholders/ai-cloister-2x3.svg',
      width: 800,
      height: 1200,
      dominantTint: '#EAF2F8',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Vertical Sanctuary',
      aspectSpec: '800 × 1200 (2:3)',
      publicPromptVisible: false,
      steps: 28,
      sampler: 'Euler Ancestral',
      cfgScale: 5.5,
      generatedAt: '2025.11',
      curatorNote:
        'Demonstrates selective prompt disclosure (publicPromptVisible: false): technical parameters are shown while the full prompt string remains private.',
    },
  },
  {
    id: 'ai-06',
    catalogNumber: 'ARC · I-06',
    title: 'Celadon Horizon Study',
    subtitle: '青瓷天际与柔雾曲面',
    category: ARTWORK_CATEGORIES.AI_ART,
    categoryBadge: 'AI Art · NovelAI',
    published: true,
    order: 6,
    createdAt: '2025.10',
    aspectRatio: '3:4',
    frameVariant: FRAME_VARIANTS.SALON_COMPACT,
    description:
      'Softly curved horizon lines and suspended pearl spheres poised within a calm fog-blue frame.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/ai-art/ (3:4 Portrait)',
    spatialLayout: {
      colSpan: 'medium',
      offsetY: 'up-sm',
      depthLayer: 3,
    },
    image: {
      display: '/artworks/placeholders/ai-celadon-3x4.svg',
      full: '/artworks/placeholders/ai-celadon-3x4.svg',
      width: 900,
      height: 1200,
      dominantTint: '#C9D7E6',
    },
    aiMeta: {
      generator: 'NovelAI Diffusion',
      model: 'NAI Diffusion V4 Curated (Sample Placeholder)',
      themeTag: 'Harmonic Horizon',
      aspectSpec: '900 × 1200 (3:4)',
      prompt:
        'minimalist celadon and mist blue horizon study, floating pearl spheres, gentle architectural curves, diffused skylight, gallery print quality',
      publicPromptVisible: true,
      seed: 2025101506,
      steps: 28,
      sampler: 'Euler Ancestral',
      cfgScale: 5.4,
      generatedAt: '2025.10',
      curatorNote:
        'Closing plate of the initial Wing I sequence, echoing the soft fog-blue tone of the central atrium.',
    },
  },
  {
    id: 'photo-01',
    catalogNumber: 'ARC · II-01',
    title: 'First Light Over Silent Water',
    subtitle: '破晓水境与远山淡雾',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 1,
    createdAt: '2025.11',
    aspectRatio: '16:9',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Pale sky reflections meeting stillness at dawn, framed with a generous museum matboard to preserve quiet breathing room.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (16:9 Cinema)',
    featuredInAtrium: true,
    spatialLayout: {
      colSpan: 'wide',
      offsetY: 'none',
      depthLayer: 1,
    },
    image: {
      display: '/artworks/placeholders/photo-mist-fjord-16x9.svg',
      full: '/artworks/placeholders/photo-mist-fjord-16x9.svg',
      width: 1600,
      height: 900,
      dominantTint: '#C9D7E6',
    },
    photoMeta: {
      capturedAt: '2025.11 · 06:18 Dawn',
      location: 'Northern Coastline',
      story:
        'Captured twenty minutes before sunrise when the wind dropped completely, turning the inlet into a sheet of pale mist-blue glass.',
      camera: 'Digital Full-Frame',
      lens: '35mm F1.4 Prime',
      focalLength: '35mm',
      aperture: 'f/4.0',
      shutterSpeed: '1/250s',
      iso: 'ISO 100',
      lensOrFocal: '35mm · f/4.0 · 1/250s',
      photographerNote:
        'Sample placeholder EXIF & narrative. Framed with wide ivory matboard to emphasize horizontal stillness.',
    },
  },
  {
    id: 'photo-02',
    catalogNumber: 'ARC · II-02',
    title: 'Afternoon Slant in the West Wing',
    subtitle: '西展厅的斜阳与窗棂',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 2,
    createdAt: '2025.10',
    aspectRatio: '3:2',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Natural daylight cutting across limestone plaster and pale glass mullions in a quiet gallery corridor.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (3:2 Classic)',
    spatialLayout: {
      colSpan: 'medium',
      offsetY: 'down-sm',
      depthLayer: 2,
    },
    image: {
      display: '/artworks/placeholders/photo-silent-atrium-3x2.svg',
      full: '/artworks/placeholders/photo-silent-atrium-3x2.svg',
      width: 1200,
      height: 800,
      dominantTint: '#F3EEE6',
    },
    photoMeta: {
      capturedAt: '2025.10 · Late Afternoon',
      location: 'Museum Atrium',
      story:
        'Low autumn sunlight grazing the warm plaster wall at a 32-degree angle, turning structural window mullions into a temporary sundial.',
      camera: 'Digital Full-Frame',
      lens: '50mm F1.2 Standard',
      focalLength: '50mm',
      aperture: 'f/2.8',
      shutterSpeed: '1/500s',
      iso: 'ISO 160',
      lensOrFocal: '50mm · f/2.8 · 1/500s',
    },
  },
  {
    id: 'photo-03',
    catalogNumber: 'ARC · II-03',
    title: 'Limestone Arch & Horizon',
    subtitle: '白石拱门与晨光刻度',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 3,
    createdAt: '2025.09',
    aspectRatio: '2:3',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Vertical architectural study emphasizing proportion, pale stone texture, and serene negative space.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (2:3 Vertical)',
    spatialLayout: {
      colSpan: 'compact',
      offsetY: 'up-sm',
      depthLayer: 2,
    },
    image: {
      display: '/artworks/placeholders/photo-monolith-2x3.svg',
      full: '/artworks/placeholders/photo-monolith-2x3.svg',
      width: 800,
      height: 1200,
      dominantTint: '#EAF2F8',
    },
    photoMeta: {
      capturedAt: '2025.09 · Morning',
      location: 'Observatory Courtyard',
      story:
        'Looking through a carved travertine arch toward a distant sea fog bank, isolating the transition from warm stone to cool sky.',
      camera: 'Digital Full-Frame',
      lens: '85mm F1.8 Telephoto',
      focalLength: '85mm',
      aperture: 'f/4.0',
      shutterSpeed: '1/640s',
      iso: 'ISO 100',
      lensOrFocal: '85mm · f/4.0 · 1/640s',
    },
  },
  {
    id: 'photo-04',
    catalogNumber: 'ARC · II-04',
    title: 'Courtyard Geometry at Noon',
    subtitle: '正午庭院的几何切光',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 4,
    createdAt: '2025.08',
    aspectRatio: '4:5',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Crisp architectural shadow planes meeting warm ivory stone in an open-air sculpture courtyard.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (4:5 Vertical)',
    spatialLayout: {
      colSpan: 'medium',
      offsetY: 'none',
      depthLayer: 1,
    },
    image: {
      display: '/artworks/placeholders/photo-courtyard-4x5.svg',
      full: '/artworks/placeholders/photo-courtyard-4x5.svg',
      width: 960,
      height: 1200,
      dominantTint: '#F3EEE6',
    },
    photoMeta: {
      capturedAt: '2025.08 · Solar Noon',
      location: 'Sculpture Courtyard',
      story:
        'At high noon the overhanging pergola casts a razor-sharp diagonal across the travertine steps, dividing the frame into warm ivory and cool slate.',
      camera: 'Digital Full-Frame',
      lens: '50mm F1.4 Prime',
      focalLength: '50mm',
      aperture: 'f/5.6',
      shutterSpeed: '1/800s',
      iso: 'ISO 100',
      lensOrFocal: '50mm · f/5.6 · 1/800s',
    },
  },
  {
    id: 'photo-05',
    catalogNumber: 'ARC · II-05',
    title: 'Low Tide Equilibrium',
    subtitle: '退潮时刻的静谧水平线',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 5,
    createdAt: '2025.07',
    aspectRatio: '1:1',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Square-format coastal study where pale sky and shallow tidal mirror merge into a single mist horizon.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (1:1 Square)',
    spatialLayout: {
      colSpan: 'compact',
      offsetY: 'down-sm',
      depthLayer: 3,
    },
    image: {
      display: '/artworks/placeholders/photo-tide-1x1.svg',
      full: '/artworks/placeholders/photo-tide-1x1.svg',
      width: 1000,
      height: 1000,
      dominantTint: '#DCE7F2',
    },
    photoMeta: {
      capturedAt: '2025.07 · Blue Hour',
      location: 'Estuary Flats',
      story:
        'A thin film of tidal water remained over the sandbanks, erasing the seam between earth and overcast sky.',
      camera: 'Medium Format Digital',
      lens: '65mm F2.8',
      focalLength: '65mm',
      aperture: 'f/8.0',
      shutterSpeed: '1/125s',
      iso: 'ISO 64',
      lensOrFocal: '65mm · f/8.0 · 1/125s',
    },
  },
  {
    id: 'photo-06',
    catalogNumber: 'ARC · II-06',
    title: 'Morning Veranda Colonnade',
    subtitle: '晨光回廊与透视立柱',
    category: ARTWORK_CATEGORIES.PHOTOGRAPHY,
    categoryBadge: 'Photography · Still Frame',
    published: true,
    order: 6,
    createdAt: '2025.06',
    aspectRatio: '16:9',
    frameVariant: FRAME_VARIANTS.COLLECTOR_MAT,
    description:
      'Long horizontal perspective along a sunlit museum veranda, capturing rhythmic columns and soft morning haze.',
    isPlaceholder: true,
    placeholderNote: 'Replace via public/artworks/photography/ (16:9 Cinema)',
    spatialLayout: {
      colSpan: 'wide',
      offsetY: 'up-sm',
      depthLayer: 2,
    },
    image: {
      display: '/artworks/placeholders/photo-veranda-16x9.svg',
      full: '/artworks/placeholders/photo-veranda-16x9.svg',
      width: 1600,
      height: 900,
      dominantTint: '#EAF2F8',
    },
    photoMeta: {
      capturedAt: '2025.06 · Early Morning',
      location: 'East Veranda',
      story:
        'Repeating colonnade pillars create a natural musical cadence as early daylight filters through the eastern glass canopy.',
      camera: 'Digital Full-Frame',
      lens: '28mm F2.0 Wide',
      focalLength: '28mm',
      aperture: 'f/5.6',
      shutterSpeed: '1/320s',
      iso: 'ISO 125',
      lensOrFocal: '28mm · f/5.6 · 1/320s',
    },
  },
];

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
