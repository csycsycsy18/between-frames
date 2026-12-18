import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { ArtworkItem, CuratorProfile } from '../../../src/types/gallery.ts';
import { createPublicSnapshot } from '../content/create-public-snapshot.ts';
import { validatePublicContent } from '../content/validate-public-content.ts';

const publicDirectory = fileURLToPath(new URL('../../../public/', import.meta.url));
const profile: CuratorProfile = {
  siteTitle: 'Test site', tagline: 'Tagline', introLead: 'Intro', curatorName: 'Curator',
  curatorRole: 'Artist', philosophy: 'Philosophy', interests: ['Photography'],
  techStack: [{ category: 'Language', items: ['TypeScript'] }],
  links: [{ label: 'Contact', href: '', note: 'Unavailable', isPlaceholder: true }],
};
const imagePath = '/artworks/placeholders/ai-sanctuary-3x4.svg';
const artwork: ArtworkItem = {
  id: 'test-01', catalogNumber: 'TEST 01', title: 'Title', subtitle: '', category: 'ai-art',
  categoryBadge: 'AI Art', createdAt: '2026.03', aspectRatio: '3:4', frameVariant: 'hero-museum',
  description: 'Public description', isPlaceholder: true,
  image: { display: imagePath, full: imagePath, width: 900, height: 1200, dominantTint: '#DCE7F2' },
};
const metadata = { generator: 'Generator', themeTag: 'Theme', aspectSpec: '900 × 1200' };
const privateMarker = 'studio-test-private-marker';

test('projects only public fields and retains explicitly approved prompts and display order', () => {
  const profileInput = {
    ...profile, privateNote: privateMarker,
    links: [{ ...profile.links[0], privateNote: privateMarker }],
  };
  const approved = { ...artwork, id: 'approved', aiMeta: { ...metadata, publicPromptVisible: true, prompt: 'Public', negativePrompt: 'Also public' } };
  const hidden = { ...artwork, id: 'hidden', published: false, title: privateMarker };
  const restricted = {
    ...artwork, id: 'restricted',
    image: { ...artwork.image, rawPath: privateMarker },
    aiMeta: { ...metadata, publicPromptVisible: false, prompt: privateMarker, negativePrompt: privateMarker },
    photoMeta: { location: 'Public location', gps: privateMarker },
  };
  const unspecified = { ...artwork, id: 'unspecified', aiMeta: { ...metadata, prompt: privateMarker } };
  const input = [approved, hidden, restricted, unspecified];
  const original = structuredClone(input);
  const first = createPublicSnapshot(profileInput, input, publicDirectory);
  assert.deepEqual(first.profile, profile);
  assert.deepEqual(first.artworks.map(({ id }) => id), ['approved', 'restricted', 'unspecified']);
  assert.deepEqual(first.artworks[0].aiMeta, approved.aiMeta);
  assert.deepEqual(first.artworks[1].aiMeta, { ...metadata, publicPromptVisible: false });
  assert.deepEqual(first.artworks[2].aiMeta, metadata);
  assert.equal(JSON.stringify(first).includes(privateMarker), false);
  assert.equal(JSON.stringify(createPublicSnapshot(profileInput, input, publicDirectory)), JSON.stringify(first));
  assert.deepEqual(input, original);
});

test('fails before returning a snapshot when a public reference is invalid', () => {
  const badArtwork = { ...artwork, image: { ...artwork.image, full: '/missing.webp' } };
  assert.throws(() => createPublicSnapshot(profile, [badArtwork], publicDirectory), /artworks\.0\.image\.full/);
});
test('the checked-in snapshot validates and serves the legacy data entry points', async () => {
  const { PUBLIC_SITE_CONTENT } = await import('../../../src/content/public-site-content.ts');
  const { CURATOR_PROFILE } = await import('../../../src/data/profile.ts');
  const { ARTWORKS_COLLECTION } = await import('../../../src/data/artworks.ts');
  const validated = validatePublicContent(PUBLIC_SITE_CONTENT, publicDirectory);
  assert.equal(validated.ok, true, 'The checked-in public snapshot must satisfy its schema.');
  assert.equal(CURATOR_PROFILE, PUBLIC_SITE_CONTENT.profile);
  assert.equal(ARTWORKS_COLLECTION, PUBLIC_SITE_CONTENT.artworks);
});

test('legacy queries preserve global and category ordering after migration', async () => {
  const { getPublishedArtworks, getPublishedArtworksByCategory } = await import('../../../src/data/artworks.ts');
  const collection: ArtworkItem[] = [
    { ...artwork, id: 'late-ai', order: 2 },
    { ...artwork, id: 'first-photo', category: 'photography', order: 1 },
    { ...artwork, id: 'second-photo', category: 'photography', order: 1 },
    { ...artwork, id: 'hidden-ai', order: 0, published: false },
    { ...artwork, id: 'early-ai', order: 1 },
    { ...artwork, id: 'unordered-ai' },
  ];
  const ids = (works: ArtworkItem[]) => works.map(({ id }) => id);

  assert.deepEqual(ids(getPublishedArtworks(collection)),
    ['first-photo', 'second-photo', 'early-ai', 'late-ai', 'unordered-ai']);
  assert.deepEqual(ids(getPublishedArtworksByCategory('ai-art', collection)),
    ['early-ai', 'late-ai', 'unordered-ai']);
  assert.deepEqual(ids(getPublishedArtworksByCategory('photography', collection)),
    ['first-photo', 'second-photo']);
});
