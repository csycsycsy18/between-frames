import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { getEntranceArtwork, getAtelierArtworks } from '../../../src/data/artworks.ts';

const original: ArtworkItem = {
  id: 'sample', title: 'Sample', subtitle: '', catalogNumber: 'TEST 01',
  category: 'ai-art', categoryBadge: 'AI Art', createdAt: '2026.03',
  aspectRatio: '3:4', frameVariant: 'hero-museum', description: '', isPlaceholder: true,
  image: { display: '/sample.webp', full: '/sample.webp', width: 900, height: 1200, dominantTint: '#DCE7F2' },
};
const hidden = { ...original, id: 'hidden', published: false, featuredInEntrance: true };
const single = { ...original, id: 'only', featuredInEntrance: false };

test('empty and entirely hidden collections have no artwork to display', () => {
  assert.equal(getEntranceArtwork([]), undefined);
  assert.equal(getEntranceArtwork([hidden]), undefined);
  assert.deepEqual(getAtelierArtworks([hidden]), []);
});

test('a single public work supplies both visitor entries', () => {
  assert.equal(getEntranceArtwork([hidden, single]), single);
  assert.deepEqual(getAtelierArtworks([hidden, single]), [single]);
});

test('a 12-work collection keeps the featured work and atelier declaration order', () => {
  const collection = Array.from({ length: 12 }, (_, index) => ({
    ...single, id: 'work-' + index, order: 12 - index,
    featuredInEntrance: index === 4,
  }));
  assert.equal(getEntranceArtwork(collection), collection[4]);
  assert.deepEqual(getAtelierArtworks(collection).slice(0, 5), collection.slice(0, 5));
});

test('larger collections use featured priority and fall back to stable public sorting', () => {
  const collection = Array.from({ length: 24 }, (_, index) => ({
    ...single, id: 'work-' + index, order: 24 - index,
  }));
  assert.equal(getEntranceArtwork([hidden, ...collection]), collection[23]);
  const featured = { ...collection[10], featuredInEntrance: true };
  collection[10] = featured;
  assert.equal(getEntranceArtwork([hidden, ...collection]), featured);
  assert.deepEqual(getAtelierArtworks([hidden, ...collection]), collection);
});

test('focal fallback preserves declaration order for equally ranked public works', () => {
  const first = { ...single, id: 'first', order: 2 };
  const second = { ...single, id: 'second', order: 2 };
  assert.equal(getEntranceArtwork([hidden, first, second]), first);
  assert.equal(getEntranceArtwork([hidden, second, first]), second);
});
