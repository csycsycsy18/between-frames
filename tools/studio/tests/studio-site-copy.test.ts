import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultSiteCopy, siteAnchor, siteLinks } from '../../../src/content/site-copy.ts';
import { renderSiteSeo } from '../../../src/content/site-seo.ts';
import { siteCopySchema } from '../content/site-copy-schema.ts';

test('hidden sections disappear from both menus and fall back from known anchors', () => {
  const copy = { ...defaultSiteCopy, visible: { ...defaultSiteCopy.visible, atrium: false, photography: false } };
  assert.deepEqual(siteLinks(copy).map(({ id }) => id), ['entrance', 'ai-art', 'about']);
  assert.equal(siteAnchor(copy, '#photography'), 'entrance');
  assert.equal(siteAnchor(copy, '#ai-art'), 'ai-art');
  assert.equal(siteAnchor(copy, '#unknown'), undefined);
});

test('site copy refuses unknown or blank fields and escapes SEO values in HTML', () => {
  assert.deepEqual(siteCopySchema.parse(defaultSiteCopy), defaultSiteCopy);
  assert.ok(!siteCopySchema.safeParse({ ...defaultSiteCopy, header: { ...defaultSiteCopy.header, path: '/private' } }).success);
  assert.ok(!siteCopySchema.safeParse({ ...defaultSiteCopy, entrance: { ...defaultSiteCopy.entrance, lead: '  ' } }).success);
  const html = renderSiteSeo('<title>Original</title><meta name="description" content="Original" />',
    { title: '<script>', description: 'Quote " & <$&>' });
  assert.equal(html, '<title>&lt;script&gt;</title><meta name="description" content="Quote &quot; &amp; &lt;$&amp;&gt;" />');
});


test('a broken HTML template cannot silently retain default SEO metadata', () => {
  assert.throws(() => renderSiteSeo('<title>Original</title>', defaultSiteCopy.seo), /requires a title and description/);
});
