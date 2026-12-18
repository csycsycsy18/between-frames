import { isRepositoryUrl } from '../../../src/content/portfolio.ts';
import { z } from 'zod';
import { mediaUseSchema } from './media-content.ts';
import { isPublicLink } from './validate-public-content.ts';

export const collectionKinds = ['projects', 'experiences', 'links'] as const;
export type CollectionKind = (typeof collectionKinds)[number];

const text = z.string().max(12000);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const entrySchema = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  title: z.string().trim().min(1).max(160),
  summary: text,
  details: text,
  order: z.int().nonnegative(),
  featured: z.boolean(),
  public: z.boolean(),
  archived: z.boolean(),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).optional(),
  status: z.enum(['planned', 'active', 'completed']).optional(),
  stack: text.optional(),
  role: text.optional(),
  organization: text.optional(),
  category: z.enum(['education', 'competition', 'certification', 'internship', 'open-source', 'milestone', 'other']).optional(),
  location: text.optional(),
  started: month.optional(),
  ended: month.optional(),
  href: text.optional(),
  placement: z.enum(['profile', 'project', 'global']).optional(),
  isPlaceholder: z.boolean().optional(),
  cover: mediaUseSchema.optional(),
  screenshots: z.array(mediaUseSchema).max(24).optional(),
});

export const collectionsSchema = z.strictObject({
  projects: z.array(entrySchema).max(250),
  experiences: z.array(entrySchema).max(250),
  links: z.array(entrySchema).max(250),
}).superRefine((collections, context) => {
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const kind of collectionKinds) {
    collections[kind].forEach((entry, index) => {
      const issue = (key: string, message: string) => context.addIssue({
        code: 'custom', path: [kind, index, key], message,
      });
      if (ids.has(entry.id)) issue('id', '条目标识重复。');
      ids.add(entry.id);
      if (entry.started && entry.ended && entry.ended < entry.started) issue('ended', '结束月份不能早于开始月份。');
      if (kind !== 'projects' && (entry.cover || entry.screenshots)) issue('cover', 'Only projects support these images.');
      if (kind === 'projects') {
        if (entry.href?.trim() && !isRepositoryUrl(entry.href.trim())) issue('href', 'Invalid project repository URL.');
        if (!entry.slug || slugs.has(entry.slug)) issue('slug', '项目短名必填，且须唯一。');
        if (entry.slug) slugs.add(entry.slug);
      }
      if (kind === 'experiences' && !entry.category) issue('category', '请选择经历类别。');
      if (kind === 'links') {
        if (!entry.placement) issue('placement', '请选择链接位置。');
        if (!(entry.href === '' && entry.isPlaceholder) && (!entry.href || !isPublicLink(entry.href))) {
          issue('href', '输入有效的 HTTP、HTTPS 或邮件地址。');
        }
      }
    });
  }
});

export type StudioEntry = z.infer<typeof entrySchema>;
export type StudioCollections = z.infer<typeof collectionsSchema>;
export const emptyCollections = (): StudioCollections => ({ projects: [], experiences: [], links: [] });
