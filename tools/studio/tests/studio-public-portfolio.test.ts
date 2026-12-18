import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { createPublicSnapshot } from '../content/create-public-snapshot.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPublicPortfolio } from '../content/create-public-portfolio.ts';
import { defaultSiteCopy, siteLinks, siteAnchor } from '../../../src/content/site-copy.ts';
import type { StudioEntry, StudioCollections } from '../content/editor-content.ts';

const base: StudioEntry = { id: 'first', title: 'Ordinary', summary: '', details: '', order: 0, featured: false, public: true, archived: false };
const id = 'a'.repeat(64);
const replacement = 'b'.repeat(64);
const publicImage = { src: '/media/studio/' + 'c'.repeat(64) + '.webp', width: 800, height: 440 };
const physical = [id, replacement];
const images = new Map([[replacement, publicImage]]);
const media = { assets: [{ id, contentId: replacement, label: 'Photo', alt: 'Default alt', archived: false }], artworks: [] };

test('projects publish featured order and shared screenshots through the approved content mapping', () => {
  const collections: StudioCollections = {
    projects: [
      { ...base, slug: 'ordinary' },
      { ...base, id: 'featured', title: 'Featured', slug: 'featured', featured: true, order: 5, href: 'https://example.invalid/repository',
        cover: { id }, screenshots: [{ id, alt: 'Screenshot override' }, { id }] },
      { ...base, id: 'hidden', title: 'PRIVATE_MARKER', slug: 'hidden', archived: true, screenshots: [{ id: 'd'.repeat(64) }] },
      { ...base, id: 'private', title: 'PRIVATE_MARKER', slug: 'private', public: false },
    ],
    experiences: [], links: [{ ...base, id: 'link', title: 'PRIVATE_MARKER' }],
  };
  const output = createPublicPortfolio(collections, media, physical, images);
  assert.deepEqual(output.projects.map(({ id }) => id), ['featured', 'first']);
  assert.deepEqual(output.projects[0].screenshots, [{ ...publicImage, alt: 'Screenshot override' }, { ...publicImage, alt: 'Default alt' }]);
  assert.equal(output.projects[0].repository, 'https://example.invalid/repository');
  assert.ok(!JSON.stringify(output).includes('PRIVATE_MARKER'));
  assert.deepEqual(siteLinks(defaultSiteCopy, output).map(({ id }) => id), ['entrance', 'atrium', 'ai-art', 'photography', 'projects', 'about']);
  assert.equal(siteAnchor(defaultSiteCopy, '#experience', output), 'entrance');
});

test('experiences are newest first and restored records reappear without exposing location', () => {
  const entries: StudioCollections = { projects: [], links: [], experiences: [
    { ...base, id: 'old', title: 'Older', category: 'education', started: '2023-09', location: 'PRIVATE_LOCATION' },
    { ...base, id: 'new', title: 'Newer', category: 'internship', started: '2025-06' },
    { ...base, id: 'unknown', title: 'Undated', category: 'milestone' },
    { ...base, id: 'award', title: 'Recognition', category: 'competition', ended: '2025-06', order: 3 },
  ] };
  entries.experiences[1].archived = true;
  assert.deepEqual(createPublicPortfolio(entries, undefined, physical, images).experiences.map(({ id }) => id), ['award', 'old', 'unknown']);
  entries.experiences[1].archived = false;
  const output = createPublicPortfolio(entries, undefined, physical, images);
  assert.deepEqual(output.experiences.map(({ id }) => id), ['new', 'award', 'old', 'unknown']);
  assert.ok(!JSON.stringify(output).includes('PRIVATE_LOCATION'));
});

test('a featured project cannot expose an unapproved derivative or unsafe repository URL', () => {
  const collections: StudioCollections = { projects: [
    { ...base, slug: 'ordinary', screenshots: [{ id }] },
  ], links: [], experiences: [] };
  assert.throws(() => createPublicPortfolio(collections, media, physical, new Map()), /approved/);
  collections.projects[0].screenshots = [];
  collections.projects[0].href = 'javascript:undefined';
  assert.throws(() => createPublicPortfolio(collections, media, physical, images), /repository/);
});

test('public path approval also requires a verified physical identity and present alt', () => {
  const collections: StudioCollections = { projects: [
    { ...base, slug: 'ordinary', screenshots: [{ id, alt: 'Override' }] },
  ], experiences: [], links: [] };
  assert.throws(() => createPublicPortfolio(collections, media, [replacement], images), /approved/);
  assert.throws(() => createPublicPortfolio(collections,
    { ...media, assets: [{ ...media.assets[0], archived: true }] }, physical, images), /approved/);
  collections.projects[0].screenshots = [{ id: replacement }];
  assert.throws(() => createPublicPortfolio(collections, undefined, physical, images), /alternate text/);
});

test('the public snapshot retains validated portfolio data and refuses absent image files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-portfolio-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const profile = { siteTitle: 'Fixture', tagline: 'Tagline', introLead: '', curatorName: 'Curator',
    curatorRole: '', philosophy: '', interests: [], techStack: [], links: [] };
  const input: StudioCollections = { projects: [{ ...base, slug: 'ordinary', screenshots: [{ id }] }], experiences: [], links: [] };
  const output = createPublicPortfolio(input, media, physical, images);
  assert.throws(() => createPublicSnapshot(profile, [], root, undefined, output), /portfolio.projects.0.screenshots.0/);
  const source = await sharp({ create: { width: 800, height: 440, channels: 3, background: '#a4b6ab' } }).webp().toBuffer();
  await mkdir(join(root, 'media/studio'), { recursive: true });
  await writeFile(join(root, publicImage.src.slice(1)), source);
  assert.deepEqual(createPublicSnapshot(profile, [], root, undefined, output).portfolio, output);
});
