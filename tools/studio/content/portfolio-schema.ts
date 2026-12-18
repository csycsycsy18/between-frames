import { z } from 'zod';
import { experienceCategories, isRepositoryUrl, type PublicPortfolio } from '../../../src/content/portfolio.ts';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
const text = z.string().max(12000);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const image = z.strictObject({
  src: z.string().regex(/^\/media\/studio\/[a-f0-9]{64}\.webp$/),
  width: z.int().positive(),
  height: z.int().positive(),
  alt: z.string().trim().min(1).max(12000),
});

export const publicPortfolioSchema = z.strictObject({
  projects: z.array(z.strictObject({
    id, slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80), title: z.string().trim().min(1).max(160),
    summary: text, details: text, featured: z.boolean(), stack: text.optional(), role: text.optional(),
    repository: text.refine(isRepositoryUrl).optional(), cover: image.optional(), screenshots: z.array(image).max(24),
  })).max(250),
  experiences: z.array(z.strictObject({
    id, title: z.string().trim().min(1).max(160), category: z.enum(experienceCategories),
    summary: text, details: text, organization: text.optional(), role: text.optional(),
    started: month.optional(), ended: month.optional(),
  })).max(250),
}).superRefine((value, context) => {
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const group of ['projects', 'experiences'] as const) {
    value[group].forEach((entry, index) => {
      const issue = (field: string, message: string) => context.addIssue({
        code: 'custom', path: [group, index, field], message,
      });
      if (ids.has(entry.id)) issue('id', 'Portfolio identifiers must be unique.');
      ids.add(entry.id);
      if ('slug' in entry) {
        if (slugs.has(entry.slug)) issue('slug', 'Project slugs must be unique.');
        slugs.add(entry.slug);
      }
      if ('started' in entry && entry.started && entry.ended && entry.ended < entry.started) {
        issue('ended', 'The experience end cannot precede its start.');
      }
    });
  }
}) satisfies z.ZodType<PublicPortfolio>;
