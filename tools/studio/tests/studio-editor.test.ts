import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyCollections, collectionsSchema } from '../content/editor-content.ts';
import { copyEntry, moveEntry, initialCollections } from '../ui/editor-model.ts';
import { reconcileLegacyLinks } from '../server/legacy-links.ts';
import { saveDraftSchema } from '../server/draft-store.ts';

const profile = {
  siteTitle: 'Studio Test', curatorName: 'Curator', curatorRole: 'Designer',
  tagline: '', introLead: '', philosophy: '', interests: [], techStack: [],
  links: [{ label: 'Portfolio', href: 'https://example.invalid/', note: '' }],
};
const project = { id: 'test-project', title: 'Project', slug: 'test-project', summary: '',
  details: '', order: 0, featured: false, public: false, archived: false };

test('new collections validate without changing B1 profile-only requests', () => {
  assert.ok(saveDraftSchema.safeParse({ expectedRevision: '0', profile }).success);
  const collections = { ...emptyCollections(), projects: [project] };
  assert.ok(saveDraftSchema.safeParse({ expectedRevision: '0', profile, collections }).success);
  assert.ok(!collectionsSchema.safeParse({ ...collections, projects: [project, { ...project, id: 'other' }] }).success);
  assert.ok(!collectionsSchema.safeParse({ ...collections, links: [{
    ...project, slug: undefined, href: 'javascript:invalid', placement: 'profile',
  }] }).success);
});

test('projects copy with new IDs and slugs, and reordering retains identity', () => {
  const copy = copyEntry(project, 'projects', 'copied-id');
  assert.notEqual(copy.id, project.id);
  assert.notEqual(copy.slug, project.slug);
  assert.deepEqual(moveEntry([project, copy], copy.id, -1).map(({ id, order }) => [id, order]),
    [[copy.id, 0], [project.id, 1]]);
});

test('legacy profile links seed the collections with stable IDs', () => {
  assert.deepEqual(initialCollections(profile), initialCollections(profile));
  assert.equal(initialCollections(profile).links[0].href, profile.links[0].href);
});
test('B1 deletion and insertion on opposite sides of an unchanged link retain separate identities', () => {
  const first = { ...project, id: 'link-a', title: 'A', href: 'https://example.invalid/a', public: true, featured: true };
  const second = { ...first, id: 'link-b', title: 'B', href: 'https://example.invalid/b', order: 1, featured: false };
  const result = reconcileLegacyLinks([first, second], [
    { label: 'B', href: second.href, note: '' },
    { label: 'C', href: 'https://example.invalid/c', note: '' },
  ]);
  assert.equal(result.find((entry) => entry.title === 'A')?.archived, true);
  assert.equal(result.find((entry) => entry.title === 'B')?.id, second.id);
  const added = result.find((entry) => entry.title === 'C');
  assert.ok(added);
  assert.notEqual(added.id, first.id);
  assert.equal(added.featured, false);
});
