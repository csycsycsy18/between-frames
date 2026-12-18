import { publicPortfolioSchema } from './portfolio-schema.ts';
import { siteCopySchema } from './site-copy-schema.ts';
import { realpathSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { PUBLIC_CONTENT_VERSION, type PublicContent } from '../../../src/content/types.ts';
import { ARTWORK_CATEGORIES, FRAME_VARIANTS } from '../../../src/types/gallery.ts';

interface ContentIssue {
  path: string;
  message: string;
}

type PublicContentValidation =
  | { ok: true; content: PublicContent }
  | { ok: false; issues: ContentIssue[] };

const nonBlank = z.string().refine((value) => value.trim().length > 0, 'Must not be blank.');
const optionalText = z.string().optional();
const optionalNumberOrText = z.union([z.number(), z.string()]).optional();
const emailAddress = z.email();

export function isPublicLink(href: string) {
  if (/\s|\\/u.test(href)) return false;
  if (/^mailto:/i.test(href)) return emailAddress.safeParse(href.slice(7)).success;
  if (!/^https?:\/\/[^/]/i.test(href)) return false;

  try {
    const url = new URL(href);
    return url.hostname.length > 0 && url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

const profileLinkSchema = z.strictObject({
  label: nonBlank,
  href: z.string(),
  note: z.string(),
  isPlaceholder: z.boolean().optional(),
}).refine(({ href, isPlaceholder }) => (
  href === '' ? isPlaceholder === true : isPublicLink(href)
), {
  path: ['href'],
  message: 'Use an HTTP, HTTPS, or email address. Only a placeholder link may be blank.',
});

export const profileSchema = z.strictObject({
  siteTitle: nonBlank,
  tagline: z.string(),
  introLead: z.string(),
  curatorName: nonBlank,
  curatorRole: z.string(),
  philosophy: z.string(),
  dualPracticeEssay: optionalText,
  interests: z.array(z.string()),
  techStack: z.array(z.strictObject({ category: nonBlank, items: z.array(z.string()) })),
  links: z.array(profileLinkSchema),
});

const aiMetadataSchema = z.strictObject({
  generator: nonBlank,
  model: optionalText,
  themeTag: nonBlank,
  aspectSpec: nonBlank,
  prompt: optionalText,
  negativePrompt: optionalText,
  publicPromptVisible: z.boolean().optional(),
  seed: optionalNumberOrText,
  steps: z.int().positive().optional(),
  sampler: optionalText,
  cfgScale: z.number().optional(),
  generatedAt: optionalText,
  curatorNote: optionalText,
}).superRefine((metadata, context) => {
  if (metadata.publicPromptVisible === true) return;
  for (const field of ['prompt', 'negativePrompt'] as const) {
    if (metadata[field] !== undefined) {
      context.addIssue({
        code: 'custom',
        path: [field],
        message: 'Prompt text requires explicit approval for public visibility.',
      });
    }
  }
});

const photoMetadataSchema = z.strictObject({
  capturedAt: optionalText,
  location: optionalText,
  story: optionalText,
  camera: optionalText,
  lens: optionalText,
  focalLength: optionalText,
  aperture: optionalText,
  shutterSpeed: optionalText,
  iso: optionalNumberOrText,
  lensOrFocal: optionalText,
  photographerNote: optionalText,
});

export const artworkSchema = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/u, 'Use letters, digits, hyphens, or underscores.'),
  catalogNumber: nonBlank,
  title: nonBlank,
  subtitle: z.string(),
  category: z.enum(ARTWORK_CATEGORIES),
  categoryBadge: nonBlank,
  published: z.literal(true).optional(),
  order: z.int().optional(),
  createdAt: nonBlank,
  aspectRatio: z.enum(['3:4', '4:5', '1:1', '16:9', '3:2', '2:3']),
  frameVariant: z.enum(FRAME_VARIANTS),
  description: z.string(),
  isPlaceholder: z.boolean(),
  placeholderNote: optionalText,
  featuredInEntrance: z.boolean().optional(),
  featuredInAtrium: z.boolean().optional(),
  spatialLayout: z.strictObject({
    colSpan: z.enum(['compact', 'medium', 'wide', 'hero']),
    offsetY: z.enum(['none', 'up-sm', 'down-sm', 'down-md']),
    depthLayer: z.literal([1, 2, 3]),
  }).optional(),
  image: z.strictObject({
    display: nonBlank,
    full: nonBlank,
    srcSet: optionalText,
    width: z.int().positive(),
    height: z.int().positive(),
    dominantTint: z.string().regex(/^#[0-9a-f]{6}$/iu, 'Expected a six-digit hex color.'),
    alt: optionalText,
  }),
  aiMeta: aiMetadataSchema.optional(),
  photoMeta: photoMetadataSchema.optional(),
}).superRefine((artwork, context) => {
  if (!artwork.isPlaceholder) return;

  const [ratioWidth, ratioHeight] = artwork.aspectRatio.split(':').map(BigInt);
  if (BigInt(artwork.image.width) * ratioHeight !== BigInt(artwork.image.height) * ratioWidth) {
    context.addIssue({
      code: 'custom',
      path: ['aspectRatio'],
      message: 'The placeholder ratio must match its declared width and height.',
    });
  }
});

export const publicEntranceCoverSchema = artworkSchema.superRefine((cover, context) => {
  if (cover.id !== 'entrance-cover') context.addIssue({ code: 'custom', path: ['id'], message: 'Independent cover ID required.' });
  if (!cover.image.alt?.trim()) context.addIssue({ code: 'custom', path: ['image', 'alt'], message: 'Cover alternate text required.' });
  const sanctuary = '/artworks/placeholders/ai-sanctuary-3x4.svg';
  const managed = /^\/media\/studio\/[a-f0-9]{64}\.webp$/u;
  if (cover.isPlaceholder && (cover.image.width !== 900 || cover.image.height !== 1200)) {
    context.addIssue({ code: 'custom', path: ['image'], message: 'Sanctuary cover dimensions must match the approved placeholder.' });
  }
  if (cover.image.srcSet?.split(',').some((entry) => ![cover.image.display, cover.image.full].includes(entry.trim().split(/\s+/u)[0]))) {
    context.addIssue({ code: 'custom', path: ['image', 'srcSet'], message: 'A cover srcset must use its approved display and full images.' });
  }
  for (const key of ['display', 'full'] as const) {
    if (cover.isPlaceholder ? cover.image[key] !== sanctuary : !managed.test(cover.image[key])) {
      context.addIssue({ code: 'custom', path: ['image', key], message: 'Use a managed cover derivative or the approved sanctuary placeholder.' });
    }
  }
});

const v1PublicSchema = z.strictObject({
  schemaVersion: z.literal(1),
  profile: profileSchema,
  site: siteCopySchema.optional(),
  portfolio: publicPortfolioSchema.optional(),
  artworks: z.array(artworkSchema),
});

const publicContentSchema = z.discriminatedUnion('schemaVersion', [
  v1PublicSchema,
  v1PublicSchema.extend({ schemaVersion: z.literal(PUBLIC_CONTENT_VERSION), entranceCover: publicEntranceCoverSchema.nullable() }),
]).transform((snapshot): PublicContent => snapshot.schemaVersion === 2
  ? { ...snapshot, entranceCover: snapshot.entranceCover ?? null }
  : snapshot);

function isPublicImage(path: string, publicRoot: string, isPlaceholder: boolean) {
  if (!/^\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/u.test(path)) {
    return false;
  }

  const isRaster = /\.(?:avif|webp|png|jpe?g|gif)$/iu.test(path);
  const isLegacyPlaceholder = isPlaceholder && /^\/artworks\/placeholders\/[^/]+\.svg$/u.test(path);
  if (!isRaster && !isLegacyPlaceholder) return false;

  try {
    const filename = resolve(publicRoot, `.${path}`);
    return realpathSync(filename) === filename && statSync(filename).isFile();
  } catch {
    return false;
  }
}

function isPublicSrcSet(srcSet: string, publicRoot: string, isPlaceholder: boolean) {
  const sizes = new Set<number>();
  let kind: string | undefined;

  return srcSet.split(',').every((candidate, index, candidates) => {
    const [path, explicitDescriptor, extra] = candidate.split(/[\t\n\f\r ]+/u).filter(Boolean);
    if (!path || extra !== undefined) return false;

    const following = candidates[index + 1];
    // Without ASCII whitespace, a comma after a bare URL can become part of that URL.
    const ambiguousBareUrl = explicitDescriptor === undefined
      && following !== undefined
      && !/[\t\n\f\r ]$/u.test(candidate)
      && !/^[\t\n\f\r ]/u.test(following);
    if (ambiguousBareUrl) return false;

    const descriptor = explicitDescriptor ?? '1x';
    const width = /^[1-9]\d*w$/u.test(descriptor);
    const density = /^(?:\d+(?:\.\d+)?|\.\d+)x$/u.test(descriptor);
    if (!width && !density) return false;

    const descriptorKind = width ? 'w' : 'x';
    const size = Number(descriptor.slice(0, -1));
    if (!Number.isFinite(size) || size <= 0 || (width && !Number.isSafeInteger(size))) return false;
    if ((kind !== undefined && kind !== descriptorKind) || sizes.has(size)) return false;

    kind = descriptorKind;
    sizes.add(size);
    return isPublicImage(path, publicRoot, isPlaceholder);
  });
}

export function validatePublicContent(
  input: unknown,
  publicDirectory: string,
): PublicContentValidation {
  const parsed = publicContentSchema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues.flatMap((issue) => (
      issue.code === 'unrecognized_keys'
        ? issue.keys.map((key) => ({
            path: [...issue.path, key].join('.'),
            message: 'Field is outside the public content schema.',
          }))
        : [{ path: issue.path.join('.') || '$', message: issue.message }]
    ));
    return { ok: false, issues };
  }

  let publicRoot: string;
  try {
    publicRoot = realpathSync(publicDirectory);
    if (!statSync(publicRoot).isDirectory()) {
      return { ok: false, issues: [{ path: '$publicDirectory', message: 'Expected a public directory.' }] };
    }
  } catch {
    return { ok: false, issues: [{ path: '$publicDirectory', message: 'The public directory is unavailable.' }] };
  }

  const issues: ContentIssue[] = [];
  const ids = new Set<string>();
  const collection = parsed.data.artworks.map((artwork, index) => ({ artwork, path: 'artworks.' + index }));
  if (parsed.data.schemaVersion === 2) {
    const cover = parsed.data.entranceCover;
    if (parsed.data.artworks.some(({ id }) => id === 'entrance-cover')) {
      issues.push({ path: 'artworks', message: 'The entrance cover ID is reserved.' });
    }
    if (cover) {
      collection.push({ artwork: cover, path: 'entranceCover' });
    }
  }
  collection.forEach(({ artwork, path }) => {
    if (ids.has(artwork.id)) {
      issues.push({ path: `${path}.id`, message: 'Artwork IDs must be unique.' });
    }
    ids.add(artwork.id);

    for (const field of ['display', 'full'] as const) {
      if (!isPublicImage(artwork.image[field], publicRoot, artwork.isPlaceholder)) {
        issues.push({ path: `${path}.image.${field}`, message: 'Expected an existing public image.' });
      }
    }
    const { srcSet } = artwork.image;
    if (srcSet !== undefined && !isPublicSrcSet(srcSet, publicRoot, artwork.isPlaceholder)) {
      issues.push({ path: `${path}.image.srcSet`, message: 'Expected valid descriptors and existing public images.' });
    }
  });

  for (const [index, project] of (parsed.data.portfolio?.projects ?? []).entries()) {
    const check = (image: { src: string }, field: string) => {
      if (!isPublicImage(image.src, publicRoot, false)) {
        issues.push({ path: 'portfolio.projects.' + index + '.' + field, message: 'Expected an existing public project image.' });
      }
    };
    if (project.cover) check(project.cover, 'cover');
    project.screenshots.forEach((image, index) => check(image, 'screenshots.' + index));
  }

  return issues.length === 0 ? { ok: true, content: parsed.data } : { ok: false, issues };
}
