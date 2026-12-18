import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogue, references, originalArtworks, mediaProblem, mediaDraftSchema } from '../content/media-content.ts';

const a = 'a'.repeat(64);
const b = 'b'.repeat(64);
const legacy = new Set(['legacy-1']);
const raw = [a, b];

test('keeps the stable media ID through replacement with multiple references', () => {
  const media = { assets: [{ id: a, contentId: b, label: 'Shared photo', alt: '', archived: false }],
    avatar: { id: a }, artworks: [] };
  const projects = [{ id: 'p', title: 'Example', cover: { id: a }, screenshots: [{ id: a }] }];
  assert.equal(catalogue(raw, media.assets).find((item) => item.id === a)?.contentId, b);
  assert.equal(references(media, projects).filter((entry) => entry.id === a).length, 3);
  assert.equal(mediaProblem(media, projects, raw, legacy), undefined);
  media.assets[0].archived = true;
  assert.equal(mediaProblem(media, projects, raw, legacy), 'asset-in-use');
  assert.equal(mediaProblem(media, [], raw, legacy), 'asset-in-use');
  assert.equal(mediaProblem({ ...media, avatar: undefined }, [], raw, legacy), undefined);
});

test('validates private artwork archives and refuses unknown content or legacy IDs', () => {
  const media = { assets: [], artworks: [{
    id: 'legacy-1', title: 'Private', category: 'ai-art', catalogNumber: 'D-1', categoryBadge: '',
    subtitle: '', createdAt: '', description: '', frameVariant: 'salon-compact', aspectRatio: '3:4',
    order: 0, archived: false, public: false, featuredInEntrance: false, featuredInAtrium: false,
    aiMeta: { prompt: 'PRIVATE_C2_PROMPT', publicPromptVisible: false }, legacyId: 'legacy-1',
  }] };
  const parsed = mediaDraftSchema.parse(media);
  assert.equal(parsed.artworks[0].aiMeta?.prompt, 'PRIVATE_C2_PROMPT');
  assert.equal(mediaProblem(parsed, [], raw, new Set()), 'missing-image');
  assert.equal(mediaProblem({ ...parsed, assets: [{ id: a, contentId: 'c'.repeat(64), label: '', alt: '', archived: false }] }, [], raw, legacy), 'missing-image');
});

test('another artwork cannot claim the legacy source of an existing work', () => {
  const [source] = originalArtworks([{
    id: 'legacy-1', category: 'ai-art', title: 'Original',
    subtitle: '', description: '', catalogNumber: '', categoryBadge: '', createdAt: '',
    aspectRatio: '3:4', frameVariant: 'salon-compact', isPlaceholder: true,
    image: { display: '/unused', full: '/unused', width: 3, height: 4, dominantTint: '#000000' },
  }]);
  assert.equal(mediaProblem({ assets: [], artworks: [source] }, [], raw, legacy), undefined);
  assert.equal(mediaProblem({ assets: [], artworks: [{ ...source, id: 'new-art' }] }, [], raw, legacy), 'missing-image');
});
