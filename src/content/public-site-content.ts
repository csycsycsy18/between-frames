import snapshot from './public/site.json' with { type: 'json' };
import type { PublicContent } from './types.ts';

export const PUBLIC_SITE_CONTENT = snapshot as PublicContent;
