import type { SiteCopy } from './site-copy.ts';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function renderSiteSeo(html: string, seo: SiteCopy['seo']) {
  let titleFound = false;
  let descriptionFound = false;
  const updated = html
    .replace(/<title>[^<]*<\/title>/u, () => {
      titleFound = true;
      return '<title>' + escapeHtml(seo.title) + '</title>';
    })
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/u, (_match, left: string, right: string) => {
      descriptionFound = true;
      return left + escapeHtml(seo.description) + right;
    });
  if (!titleFound || !descriptionFound) throw new Error('The Studio SEO template requires a title and description.');
  return updated;
}
