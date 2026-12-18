import { isRepositoryUrl, type PortfolioImage, type PublicPortfolio } from '../../../src/content/portfolio.ts';
import type { StudioCollections, StudioEntry } from './editor-content.ts';
import type { MediaDraft, MediaUse } from './media-content.ts';
import { publicPortfolioSchema } from './portfolio-schema.ts';

// The caller grants access by providing the already approved public derivative paths.
export type ApprovedPortfolioMedia = ReadonlyMap<string, Omit<PortfolioImage, 'alt'>>;

const eligible = (entry: StudioEntry) => entry.public && !entry.archived;
const order = (a: StudioEntry, b: StudioEntry) => a.order - b.order || a.id.localeCompare(b.id);
export function createPublicPortfolio(
  collections: StudioCollections,
  media: MediaDraft | undefined,
  physicalIds: readonly string[],
  images: ApprovedPortfolioMedia,
): PublicPortfolio {
  const physical = new Set(physicalIds);
  const assets = new Map(media?.assets.map((asset) => [asset.id, asset]));
  const resolveImage = (use: MediaUse): PortfolioImage => {
    const asset = assets.get(use.id);
    const contentId = asset?.contentId ?? use.id;
    const image = physical.has(use.id) && physical.has(contentId) && !asset?.archived && images.get(contentId);
    if (!image) throw new Error('The project image has no approved public derivative.');
    const alt = use.alt?.trim() || asset?.alt.trim();
    if (!alt) throw new Error('An approved project image requires alternate text.');
    return { src: image.src, width: image.width, height: image.height, alt };
  };

  const projects = collections.projects.filter(eligible)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || order(a, b))
    .map((item) => {
      const repository = item.href?.trim() || undefined;
      if (repository && !isRepositoryUrl(repository)) throw new Error('Invalid project repository URL.');
      return {
        id: item.id, slug: item.slug, title: item.title, summary: item.summary, details: item.details,
        featured: item.featured, stack: item.stack, role: item.role, repository,
        cover: item.cover ? resolveImage(item.cover) : undefined,
        screenshots: (item.screenshots ?? []).map(resolveImage),
      };
    });

  const experiences = collections.experiences.filter(eligible)
    .sort((a, b) => (b.started ?? b.ended ?? '').localeCompare(a.started ?? a.ended ?? '') || order(a, b))
    .map((item) => ({
      id: item.id, title: item.title, category: item.category, summary: item.summary, details: item.details,
      organization: item.organization, role: item.role, started: item.started, ended: item.ended,
    }));

  return publicPortfolioSchema.parse({ projects, experiences });
}
