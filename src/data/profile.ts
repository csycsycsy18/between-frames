import type { CuratorProfile } from '../types/gallery';

export const CURATOR_PROFILE: CuratorProfile = {
  siteTitle: 'Between Frames',
  tagline: 'An archive of imagination, light, and memory.',
  introLead:
    'A personal collection of AI art, photography, and interactive visual experiments.',
  curatorName: 'CSY · Curator & Creative Developer',
  curatorRole: 'Creative Frontend · Visual Computing · AI Aesthetics',
  philosophy:
    'Website as an artwork, browsing as a spatial experience — blending serene architectural light with responsive tactile frames.',
  interests: [
    'NovelAI Generative Illustration',
    'Architectural & Atmospheric Photography',
    'Interactive Web Aesthetics & Motion',
    'Spatial Interfaces & Shaders',
  ],
  techStack: [
    {
      category: 'Frontend & Architecture',
      items: ['React 19', 'TypeScript 5.9', 'Vite 8', 'Modern CSS Architecture'],
    },
    {
      category: 'Motion & Graphics',
      items: ['GSAP 3', 'ScrollTrigger & Flip', 'CSS 3D Perspective', 'WebGL / Three.js (v2 Roadmap)'],
    },
    {
      category: 'Creative Workflow',
      items: ['NovelAI Diffusion', 'Digital Photography', 'Linux / WSL2 / Nginx'],
    },
  ],
  links: [
    {
      label: 'GitHub Archive',
      href: 'https://github.com/',
      note: 'Open-source repositories & experiments (Configurable in src/data/profile.ts)',
    },
  ],
};
