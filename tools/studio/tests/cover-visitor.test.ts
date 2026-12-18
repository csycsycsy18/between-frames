import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { createElement, useState, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';
import { PUBLIC_SITE_CONTENT } from '../../../src/content/public-site-content.ts';
import { defaultSiteCopy } from '../../../src/content/site-copy.ts';
import type { PublicContent } from '../../../src/content/types.ts';
import { useArtworkNavigation } from '../../../src/hooks/useArtworkNavigation.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';

const first: ArtworkItem = {
  id: 'first', title: 'First plate', subtitle: '', catalogNumber: 'A1', category: 'ai-art',
  categoryBadge: 'AI Art', createdAt: '2026.11', aspectRatio: '3:4', frameVariant: 'hero-museum',
  description: '', isPlaceholder: false, order: 1,
  image: { display: '/one.webp', full: '/large.webp', width: 300, height: 400, dominantTint: '#dddddd' },
};
const featured: ArtworkItem = {
  ...first, id: 'second', title: 'Second plate', category: 'photography', order: 2, featuredInEntrance: true,
};
const cover: ArtworkItem = {
  ...first, id: 'entrance-cover', title: 'Independent cover', catalogNumber: 'C1',
  image: { ...first.image, alt: 'Morning light at the entrance' },
};
const base = {
  profile: PUBLIC_SITE_CONTENT.profile, artworks: [first, featured],
  site: { ...defaultSiteCopy, entrance: { ...defaultSiteCopy.entrance, enter: 'Enter test gallery' } },
};

interface PreviewModules {
  App: ComponentType;
  ArtworkViewer: ComponentType<{
    artwork: ArtworkItem; isCover: boolean; activeIndex: number; totalCount: number;
    isReducedMotion: boolean; getSourceAnchorElement: () => null;
    onClose: () => void; onNext: () => void; onPrevious: () => void;
  }>;
  getAtelierArtworks: () => ArtworkItem[];
}

// Substitute only the public JSON. Run the application's real selectors, components and JSX
// through Vite without a dev server, generated files, or a real Studio draft.
async function preview(snapshot: PublicContent): Promise<PreviewModules> {
  const entry = 'virtual:cover-visitor-test';
  const result = await build({
    root: fileURLToPath(new URL('../../../', import.meta.url)),
    configFile: false, envDir: false, publicDir: false, logLevel: 'silent',
    plugins: [{
      name: 'cover-visitor-fixture',
      resolveId(id) { if (id === entry) return '\0' + entry; },
      load(id) {
        if (id.endsWith('/src/content/public/site.json')) return JSON.stringify(snapshot);
        if (id === '\0' + entry) return [
          'export { App } from "/src/App.tsx";',
          'export { ArtworkViewer } from "/src/components/viewer/ArtworkViewer.tsx";',
          'export { getAtelierArtworks } from "/src/data/artworks.ts";',
        ].join('\n');
      },
    }],
    build: {
      write: false, minify: false,
      rolldownOptions: {
        input: entry, preserveEntrySignatures: 'strict',
        external: ['react', 'react/jsx-runtime'],
        output: { codeSplitting: false, paths: (id) => import.meta.resolve(id) },
      },
    },
  });
  const [bundle] = Array.isArray(result) ? result : [result];
  assert.ok('output' in bundle);
  const chunk = bundle.output.find((item) => item.type === 'chunk' && item.isEntry);
  assert.ok(chunk?.type === 'chunk');
  return import('data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64'));
}

function renderEntrance(modules: PreviewModules) {
  const page = renderToStaticMarkup(createElement(modules.App));
  const entrance = page.match(/<section id="entrance"[\s\S]*?<\/section>/)?.[0];
  assert.ok(entrance, 'App rendered the entrance');
  return { entrance, rest: page.slice(page.indexOf(entrance) + entrance.length) };
}

function renderViewer(modules: PreviewModules, artwork: ArtworkItem, isCover: boolean, totalCount: number, activeIndex = 0) {
  return renderToStaticMarkup(createElement(modules.ArtworkViewer, {
    artwork, isCover, activeIndex, totalCount, isReducedMotion: true,
    getSourceAnchorElement: () => null, onClose() {}, onNext() {}, onPrevious() {},
  }));
}

test('v2 displays and enlarges the top-level cover independently of the two public wings', async () => {
  const modules = await preview({ ...base, schemaVersion: 2, entranceCover: cover });
  const { entrance, rest } = renderEntrance(modules);
  assert.match(entrance, /Expand Independent cover in fullscreen viewer/);
  assert.match(entrance, /alt="Morning light at the entrance"/);
  assert.match(entrance, /02 Plates/);
  assert.doesNotMatch(rest, /data-artwork-frame-id="entrance-cover"/);
  for (const id of ['first', 'second']) assert.ok(rest.includes('data-artwork-frame-id="' + id + '"'));
  assert.deepEqual(modules.getAtelierArtworks().map((item) => item.id), ['first', 'second']);
  const viewer = renderViewer(modules, cover, true, 1);
  assert.match(viewer, /首页封面/);
  assert.match(viewer, /Close fullscreen artwork viewer/);
  assert.match(viewer, /Zoom in/);
  assert.doesNotMatch(viewer, /PLATE 01 \/ 01|Next artwork in exhibition|Previous artwork in exhibition|→ NAVIGATE/);
  assert.match(renderViewer(modules, first, false, 2), /Next artwork in exhibition/);
});

test('v2 null keeps Studio entrance copy and entry actions when the collection still has plates', async () => {
  const modules = await preview({ ...base, schemaVersion: 2, entranceCover: null });
  const { entrance, rest } = renderEntrance(modules);
  assert.match(entrance, /Enter test gallery/);
  assert.match(entrance, /02 Plates/);
  assert.doesNotMatch(entrance, /fullscreen viewer|data-artwork-frame-id|FOCAL PLATE|首页封面|No artworks are currently on display/);
  assert.match(rest, /data-artwork-frame-id="first"/);
});

test('v2 can show the cover with zero visible collection works and a hidden source wing', async () => {
  const modules = await preview({
    ...base, schemaVersion: 2, entranceCover: cover, artworks: [first],
    site: { ...base.site, visible: { ...base.site.visible, 'ai-art': false } },
  });
  const { entrance, rest } = renderEntrance(modules);
  assert.match(entrance, /Expand Independent cover in fullscreen viewer/);
  assert.match(entrance, /00 Plates/);
  assert.doesNotMatch(rest, /data-artwork-frame-id/);
});

test('replacing the cover preserves collection order and removing the first plate preserves the replacement', async () => {
  const replacement = { ...cover, title: 'Replacement cover', image: featured.image };
  for (const artworks of [base.artworks, [featured]]) {
    const modules = await preview({ ...base, schemaVersion: 2, entranceCover: replacement, artworks });
    const { entrance, rest } = renderEntrance(modules);
    assert.match(entrance, /Expand Replacement cover in fullscreen viewer/);
    assert.ok(entrance.includes(artworks.length === 2 ? '02 Plates' : '01 Plate'));
    assert.deepEqual(modules.getAtelierArtworks().map(({ id }) => id), artworks.map(({ id }) => id));
    assert.doesNotMatch(rest, /data-artwork-frame-id="entrance-cover"/);
  }
});

test('v1 prefers the featured published plate and preserves its collection viewer', async () => {
  const modules = await preview({ ...base, schemaVersion: 1 });
  const { entrance } = renderEntrance(modules);
  assert.match(entrance, /Expand Second plate in fullscreen viewer/);
  assert.match(entrance, /FOCAL PLATE/);
  const viewer = renderViewer(modules, featured, false, 2, 1);
  assert.match(viewer, /PLATE 02 \/ 02/);
  assert.match(viewer, /Next artwork in exhibition/);
});

test('opening the cover isolates both navigation directions, then closing restores the collection', () => {
  const observed: Array<[string | null, number, boolean]> = [];

  // React SSR replays each transition on the same mounted hook. This exercises the
  // navigation callbacks without running browser effects or an animation timer.
  function NavigationSession() {
    const [step, setStep] = useState(0);
    const nav = useArtworkNavigation(base.artworks, cover);
    observed.push([nav.activeArtwork?.id ?? null, nav.totalCount, nav.isCover]);
    switch (step) {
      case 0: nav.openArtwork(cover, null, base.artworks); break;
      case 1: nav.selectNextArtwork(); break;
      case 2: nav.selectPreviousArtwork(); break;
      case 3: nav.closeArtwork(); break;
      case 4: nav.openArtwork(first, null, base.artworks); break;
      case 5: nav.selectNextArtwork(); break;
      case 6: nav.selectNextArtwork(); break;
      case 7: nav.selectPreviousArtwork(); break;
      default: return null;
    }
    setStep(step + 1);
    return null;
  }
  renderToStaticMarkup(createElement(NavigationSession));
  assert.deepEqual(observed, [
    [null, 2, false], ['entrance-cover', 1, true], ['entrance-cover', 1, true],
    ['entrance-cover', 1, true], [null, 2, false], ['first', 2, false],
    ['second', 2, false], ['first', 2, false], ['second', 2, false],
  ]);
});
