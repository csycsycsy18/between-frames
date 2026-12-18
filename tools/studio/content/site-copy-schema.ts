import { z } from 'zod';
import { defaultSiteCopy, type SiteCopy } from '../../../src/content/site-copy.ts';

function fields(shape: Record<string, unknown>): z.ZodType {
  return z.strictObject(Object.fromEntries(Object.entries(shape).map(([key, value]) => [
    key,
    typeof value === 'boolean' ? z.boolean()
      : typeof value === 'string' ? z.string().trim().min(1).max(1200)
        : fields(value as Record<string, unknown>),
  ])));
}

export const siteCopySchema = fields(defaultSiteCopy) as z.ZodType<SiteCopy>;
