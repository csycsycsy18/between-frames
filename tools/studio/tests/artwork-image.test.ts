import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import * as imageAssets from '../../../src/utils/imageAssets.ts';

const artwork: ArtworkItem = {
  id: 'c3-alt', title: 'Fixture title', subtitle: 'Fixture subtitle', catalogNumber: 'TEST C3',
  category: 'ai-art', categoryBadge: 'AI Art', createdAt: '2026.11', aspectRatio: '3:4',
  frameVariant: 'salon-compact', description: '', isPlaceholder: false,
  image: { display: '/display.webp', full: '/full.webp', width: 900, height: 1200, dominantTint: '#879e92' },
};

test('artwork image alt prefers the usage description and falls back to the label', () => {
  assert.equal(typeof imageAssets.resolveArtworkAlt, 'function');
  assert.equal(imageAssets.resolveArtworkAlt({ ...artwork, image: { ...artwork.image, alt: '  Painted arch  ' } }), 'Painted arch');
  assert.equal(imageAssets.resolveArtworkAlt({ ...artwork, image: { ...artwork.image, alt: ' ' } }), 'Fixture title — Fixture subtitle');
  assert.equal(imageAssets.resolveArtworkAlt({ ...artwork, subtitle: '' }), 'Fixture title');
});
