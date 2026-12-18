import assert from 'node:assert/strict';
import { mkdirSync, mkdtempDisposableSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import { validatePublicContent } from '../content/validate-public-content.ts';

const publicDirectory = fileURLToPath(new URL('../../../public/', import.meta.url));
const imagePath = '/artworks/placeholders/ai-sanctuary-3x4.svg';
const alternateImagePath = '/artworks/placeholders/ai-cloister-2x3.svg';

function exampleArtwork(overrides: Partial<ArtworkItem> = {}): ArtworkItem {
  return {
    id: 'test-plate',
    catalogNumber: 'TEST 01',
    title: 'Test artwork',
    subtitle: 'Placeholder',
    category: 'ai-art',
    categoryBadge: 'AI Art',
    createdAt: '2026.03',
    aspectRatio: '3:4',
    frameVariant: 'hero-museum',
    description: 'An artwork for validator tests.',
    isPlaceholder: true,
    image: { display: imagePath, full: imagePath, width: 900, height: 1200, dominantTint: '#DCE7F2' },
    ...overrides,
  };
}

function exampleContent(artworks = [exampleArtwork()]) {
  return {
    schemaVersion: 1,
    profile: {
      siteTitle: 'Test site',
      tagline: 'Test tagline',
      introLead: 'Introduction',
      curatorName: 'Test curator',
      curatorRole: 'Curator',
      philosophy: 'Test philosophy',
      interests: ['Photography'],
      techStack: [{ category: 'Language', items: ['TypeScript'] }],
      links: [
        { label: 'External', href: 'https://example.com/', note: 'Test link' },
        { label: 'Contact placeholder', href: '', note: 'Unavailable', isPlaceholder: true },
      ],
    },
    artworks,
  };
}

function assertInvalid(input: unknown, field: string, directory = publicDirectory) {
  const result = validatePublicContent(input, directory);
  assert.equal(result.ok, false, `Expected validation to reject ${field}`);
  assert.ok(result.issues.some(({ path }) => path === field), JSON.stringify(result.issues));
}

test('accepts valid content and preserves the current placeholder-link convention', () => {
  const content = exampleContent();
  assert.deepEqual(validatePublicContent(content, publicDirectory), { ok: true, content });
});

test('accepts an empty artwork collection', () => {
  const content = exampleContent([]);
  assert.deepEqual(validatePublicContent(content, publicDirectory), { ok: true, content });
});

test('locates unsupported versions and missing nested fields', () => {
  assertInvalid({ ...exampleContent(), schemaVersion: 3 }, 'schemaVersion');
  assertInvalid({ ...exampleContent(), schemaVersion: 2 }, 'entranceCover');
  const content = exampleContent();
  assertInvalid({ ...content, profile: { ...content.profile, siteTitle: undefined } }, 'profile.siteTitle');
});

test('locates duplicate artwork IDs at the duplicate entry', () => {
  assertInvalid(exampleContent([exampleArtwork(), exampleArtwork()]), 'artworks.1.id');
});

test('rejects invalid IDs, categories, and non-public artworks', () => {
  const artwork = exampleArtwork();
  const content = exampleContent();
  assertInvalid(exampleContent([{ ...artwork, id: '   ' }]), 'artworks.0.id');
  assertInvalid({ ...content, artworks: [{ ...artwork, category: 'unknown' }] }, 'artworks.0.category');
  assertInvalid(exampleContent([{ ...artwork, published: false }]), 'artworks.0.published');
});

test('rejects non-positive, fractional, and unsafe pixel dimensions', () => {
  const artwork = exampleArtwork();
  for (const width of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assertInvalid(exampleContent([{ ...artwork, image: { ...artwork.image, width } }]), 'artworks.0.image.width');
  }
  assertInvalid(exampleContent([{ ...artwork, image: { ...artwork.image, height: 0 } }]), 'artworks.0.image.height');
});

test('legacy placeholders must match their declared aspect ratio', () => {
  const artwork = exampleArtwork({ aspectRatio: '1:1' });
  assertInvalid(exampleContent([artwork]), 'artworks.0.aspectRatio');
});

test('the frame tint accepts a hex color and rejects other background values', () => {
  const artwork = exampleArtwork();
  const image = { ...artwork.image, dominantTint: 'url("https://example.com/test.png")' };
  assertInvalid(exampleContent([{ ...artwork, image }]), 'artworks.0.image.dominantTint');
});

test('rejects invalid paths and missing public image files at the referencing field', () => {
  const artwork = exampleArtwork();
  for (const display of [
    '/artworks/placeholders/missing.svg',
    '/artworks/../artworks/placeholders/ai-sanctuary-3x4.svg',
    '//example.com/image.webp',
    'https://example.com/image.webp',
    '/index.html',
  ]) {
    assertInvalid(exampleContent([{ ...artwork, image: { ...artwork.image, display } }]), 'artworks.0.image.display');
  }
  assertInvalid(exampleContent([{ ...artwork, isPlaceholder: false }]), 'artworks.0.image.display');
});

test('checks all responsive image candidates', () => {
  const artwork = exampleArtwork();
  const srcSet = `${imagePath} 900w, ${alternateImagePath} 800w`;
  const content = exampleContent([{ ...artwork, image: { ...artwork.image, srcSet } }]);
  assert.deepEqual(validatePublicContent(content, publicDirectory), { ok: true, content });
  for (const invalid of [' /missing.webp 600w ', `${imagePath} 900x, ${alternateImagePath} 800w`, `${imagePath} nope`]) {
    assertInvalid(exampleContent([{ ...artwork, image: { ...artwork.image, srcSet: invalid } }]), 'artworks.0.image.srcSet');
  }
});

test('responsive image candidates follow browser ASCII whitespace rules', () => {
  const artwork = exampleArtwork();
  const makeContent = (srcSet: string) => exampleContent([{ ...artwork, image: { ...artwork.image, srcSet } }]);

  for (const srcSet of [`${imagePath}, ${alternateImagePath} 2x`, `${imagePath} 900w,${alternateImagePath} 800w`]) {
    const content = makeContent(srcSet);
    assert.deepEqual(validatePublicContent(content, publicDirectory), { ok: true, content });
  }

  assertInvalid(makeContent(`${imagePath},${alternateImagePath} 2x`), 'artworks.0.image.srcSet');
  assertInvalid(makeContent(`${imagePath}\u00a0900w`), 'artworks.0.image.srcSet');
});

test('rejects image symlinks that resolve outside the supplied public directory', () => {
  using fixture = mkdtempDisposableSync(join(tmpdir(), 'studio-content-'));
  const directory = join(fixture.path, 'public');
  const privateFile = join(fixture.path, 'private.webp');
  mkdirSync(directory);
  writeFileSync(privateFile, 'Test-only file');
  symlinkSync(privateFile, join(directory, 'preview.webp'));

  const artwork = exampleArtwork();
  const content = exampleContent([{ ...artwork, image: { ...artwork.image, display: '/preview.webp' } }]);
  assertInvalid(content, 'artworks.0.image.display', directory);
});

test('rejects a symlink used to alias an SVG into the legacy placeholder directory', () => {
  using fixture = mkdtempDisposableSync(join(tmpdir(), 'studio-content-'));
  const directory = join(fixture.path, 'public');
  const placeholders = join(directory, 'artworks', 'placeholders');
  mkdirSync(placeholders, { recursive: true });
  writeFileSync(join(directory, 'other.svg'), '<svg/>');
  writeFileSync(join(directory, imagePath), '<svg/>');
  symlinkSync(join(directory, 'other.svg'), join(placeholders, 'alias.svg'));

  const artwork = exampleArtwork();
  const image = { ...artwork.image, display: '/artworks/placeholders/alias.svg' };
  assertInvalid(exampleContent([{ ...artwork, image }]), 'artworks.0.image.display', directory);
});

test('accepts HTTP, HTTPS, and explicit email links', () => {
  const content = exampleContent();
  content.profile.links.push(
    { label: 'HTTP', href: 'http://example.com/', note: '' },
    { label: 'Email', href: 'mailto:studio@example.com', note: '' },
  );
  assert.deepEqual(validatePublicContent(content, publicDirectory), { ok: true, content });
});

test('rejects blank ordinary links and unsafe or malformed link addresses', () => {
  for (const href of ['', 'javascript:void(0)', 'data:text/plain,test', '//example.com', 'https:example.com', 'https://', 'mailto:', 'https://user:secret@example.com']) {
    const content = exampleContent();
    content.profile.links[0].href = href;
    assertInvalid(content, 'profile.links.0.href');
  }
});

test('accepts prompt fields only with explicit public visibility', () => {
  const meta = { generator: 'Generator', themeTag: 'Test', aspectSpec: '900 × 1200' };
  const approved = exampleContent([exampleArtwork({
    aiMeta: { ...meta, publicPromptVisible: true, prompt: 'Public example', negativePrompt: 'Public example' },
  })]);
  assert.deepEqual(validatePublicContent(approved, publicDirectory), { ok: true, content: approved });

  for (const publicPromptVisible of [false, undefined]) {
    const restricted = exampleContent([exampleArtwork({
      aiMeta: { ...meta, publicPromptVisible, prompt: 'Private marker', negativePrompt: 'Private marker' },
    })]);
    assertInvalid(restricted, 'artworks.0.aiMeta.prompt');
    assertInvalid(restricted, 'artworks.0.aiMeta.negativePrompt');
  }
});

test('rejects unknown fields in nested public objects', () => {
  const artwork = exampleArtwork({ category: 'photography' });
  const content = {
    ...exampleContent(),
    artworks: [{ ...artwork, photoMeta: { gps: 'Private marker' } }],
  };
  assertInvalid(content, 'artworks.0.photoMeta.gps');
});
