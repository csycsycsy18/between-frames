import { ARTWORK_CATEGORIES, FRAME_VARIANTS, type ArtworkItem } from '../types/gallery';

// An editorial cover with its own identity. It is never a collection or slideshow entry.
export const ENTRANCE_COVER: ArtworkItem = {
  id: 'entrance-cover',
  catalogNumber: 'COVER · 01',
  title: 'Sanctuary of Morning Glass',
  subtitle: '晨雾拱廊与浮光圣所',
  category: ARTWORK_CATEGORIES.AI_ART,
  categoryBadge: 'AI Art · NovelAI',
  createdAt: '2026.03',
  aspectRatio: '3:4',
  frameVariant: FRAME_VARIANTS.HERO_MUSEUM,
  description:
    'Translucent architectural arches bathed in early morning mist, exploring weightless spatial geometry and pearl-tinted refraction.',
  isPlaceholder: true,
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
  },
};
