import type { CuratorProfile } from '../types/gallery';

/**
 * Curator Profile & Exhibition Statement Configuration.
 *
 * All personal details, links, and notes below are structured for direct editing.
 * No fabricated career history, photography awards, or private contact data are included.
 */
export const CURATOR_PROFILE: CuratorProfile = {
  siteTitle: 'Between Frames',
  tagline: 'An archive of imagination, light, and memory.',
  introLead:
    'A personal digital art museum and photography archive exploring the quiet threshold between latent synthesis and optical observation.',
  curatorName: 'CSY · Curator & Creative Developer',
  curatorRole: 'AI Illustration · Photography · Interactive Web Architecture',
  philosophy:
    'Website as an artwork, browsing as a spatial experience — pairing warm cream limestone surfaces, mist-blue skylight refraction, and tactile pearl-white frames that invite unhurried contemplation.',
  dualPracticeEssay:
    'In this archive, NovelAI illustration and optical photography are treated not as opposing media, but as two lenses on light and stillness. Observing natural dawn mist, architectural proportion, and exposure cadence through a camera informs how prompts and atmospheric palettes are shaped in latent space; in turn, generative composition sharpens the eye for quiet geometry in the physical world.',
  interests: [
    'NovelAI Generative Illustration & Prompt Craft',
    'Atmospheric & Architectural Photography',
    'Spatial Web Typography & Tactile Micro-Interactions',
    'Real-Time Shaders & 3D Camera Choreography',
  ],
  techStack: [
    {
      category: 'Frontend & Spatial UI',
      items: [
        'React 19',
        'TypeScript 5.9',
        'Vite 8',
        'CSS Modules & Design Tokens',
      ],
    },
    {
      category: 'Motion & Visual Computing',
      items: [
        'GSAP 3 (ScrollTrigger & Flip)',
        'CSS 3D Perspective & Backface Architecture',
        'WebGL / Three.js / GLSL (Phase 2 Lab)',
      ],
    },
    {
      category: 'Creative & Infrastructure',
      items: [
        'NovelAI Diffusion Workflow',
        'Digital Optical Photography',
        'Linux / WSL2 / Nginx Static Architecture',
      ],
    },
  ],
  links: [
    {
      label: 'GitHub Repository',
      href: 'https://github.com/csycsycsy18',
      note: 'Codebase & visual experiments (Editable in src/data/profile.ts)',
      isPlaceholder: false,
    },
    {
      label: 'Curatorial Contact (Placeholder)',
      href: '',
      note: 'Editable contact channel — replace href, label & set isPlaceholder: false in src/data/profile.ts when ready',
      isPlaceholder: true,
    },
  ],
};
