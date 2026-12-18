import { randomUUID } from 'node:crypto';
import type { CuratorProfile } from '../../../src/types/gallery.ts';
import type { StudioEntry } from '../content/editor-content.ts';

type Links = CuratorProfile['links'];

const isVisible = (link: StudioEntry) => link.public && !link.archived;
function projectLink(link: StudioEntry): Links[number] {
  return { label: link.title, href: link.href ?? '', note: link.summary, isPlaceholder: link.isPlaceholder };
}

export function projectLinks(links: StudioEntry[]): Links {
  return links.filter(isVisible).sort((a, b) => a.order - b.order).map(projectLink);
}

function sameLink(a: Links[number], b: Links[number]) {
  return a.label === b.label && a.href === b.href && a.note === b.note && a.isPlaceholder === b.isPlaceholder;
}

function anchorSpans(ids: (string | undefined)[]) {
  let left = '';
  let right = '';
  const following = [...ids].reverse().map((id) => {
    const previous = right;
    if (id) right = id;
    return previous;
  }).reverse();
  return ids.map((id, index) => {
    const span = left + ':' + following[index];
    if (id) left = id;
    return span;
  });
}

export function reconcileLegacyLinks(links: StudioEntry[], incoming: Links): StudioEntry[] {
  const sorted = [...links].sort((a, b) => a.order - b.order);
  const visible = sorted.filter(isVisible);
  if (visible.length === incoming.length && visible.every((link, i) => sameLink(projectLink(link), incoming[i]))) return links;

  const remaining = new Set(visible);
  // Reserve exact matches first so a legacy reorder keeps identity. The old API has no IDs for renamed rows.
  const exact = incoming.map((item) => {
    const match = [...remaining].find((link) => sameLink(projectLink(link), item));
    if (match) remaining.delete(match);
    return match;
  });
  const anchors = new Set(exact);
  const oldSpans = anchorSpans(visible.map((link) => anchors.has(link) ? link.id : undefined));
  const newSpans = anchorSpans(exact.map((link) => link?.id));
  const unmatchedBySpan = new Map<string, StudioEntry[]>();
  visible.forEach((link, i) => {
    if (!remaining.has(link)) return;
    const bucket = unmatchedBySpan.get(oldSpans[i]) ?? [];
    bucket.push(link);
    unmatchedBySpan.set(oldSpans[i], bucket);
  });
  const next = incoming.map((value, i) => {
    const original = exact[i] ?? unmatchedBySpan.get(newSpans[i])?.shift();
    if (original) remaining.delete(original);
    return {
      id: randomUUID(), details: '', order: 0, featured: false, placement: 'profile' as const,
      ...original,
      title: value.label, href: value.href, summary: value.note, isPlaceholder: value.isPlaceholder,
      public: true, archived: false,
    };
  });
  let position = 0;
  const merged = sorted.flatMap((link) => {
    if (!isVisible(link)) return [link];
    const replacement = next[position++];
    return replacement ? [replacement] : [];
  });
  return [...merged, ...next.slice(position), ...[...remaining].map((link) => ({ ...link, archived: true }))]
    .map((link, order) => ({ ...link, order }));
}
