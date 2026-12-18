import type { CuratorProfile } from '../../../src/types/gallery.ts';
import type { CollectionKind, StudioCollections, StudioEntry } from '../content/editor-content.ts';

export function initialCollections(profile: CuratorProfile): StudioCollections {
  return {
    projects: [],
    experiences: [],
    links: profile.links.map((link, index) => ({
      id: 'legacy-link-' + index, title: link.label, summary: link.note, details: '',
      order: index, featured: false, public: true, archived: false,
      href: link.href, isPlaceholder: link.isPlaceholder, placement: 'profile',
    })),
  };
}

export function ordered(entries: StudioEntry[]) {
  return [...entries].sort((first, second) => first.order - second.order);
}

export function newEntry(kind: CollectionKind, id: string, order: number): StudioEntry {
  const common = { id, title: '', summary: '', details: '', order, featured: false, public: false, archived: false };
  if (kind === 'projects') return { ...common, slug: '', status: 'planned' };
  if (kind === 'experiences') return { ...common, category: 'other' };
  return { ...common, href: '', placement: 'profile' };
}

export function coverPromptNotice(cover?: { aiMeta?: { publicPromptVisible?: boolean } } | null): string {
  if (cover === undefined) return '沿用旧版首页，未设置独立封面。';
  if (cover === null) return '无首页封面。';
  return cover.aiMeta?.publicPromptVisible === true
    ? '首页封面已授权公开正向和负向提示词。'
    : '首页封面未授权公开提示词。';
}

export function copyEntry(entry: StudioEntry, kind: CollectionKind, id: string): StudioEntry {
  return {
    ...entry, id, title: entry.title.slice(0, 150) + '（副本）', public: false, archived: false, featured: false,
    ...(kind === 'projects' ? { slug: (entry.slug || 'project').slice(0, 40).replace(/-+$/, '') + '-copy-' + id.slice(0, 8) } : {}),
  };
}

export function moveEntry(entries: StudioEntry[], id: string, offset: -1 | 1) {
  const sorted = ordered(entries);
  const index = sorted.findIndex((entry) => entry.id === id);
  if (index < 0) return entries;
  const active = sorted.filter((entry) => !entry.archived);
  const activeIndex = active.findIndex((entry) => entry.id === id);
  const neighbor = active[activeIndex + offset];
  if (activeIndex < 0 || !neighbor) return entries;
  const neighborIndex = sorted.indexOf(neighbor);
  [sorted[index], sorted[neighborIndex]] = [sorted[neighborIndex], sorted[index]];
  return sorted.map((entry, order) => ({ ...entry, order }));
}
