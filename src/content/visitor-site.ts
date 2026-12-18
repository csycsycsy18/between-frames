import { PUBLIC_SITE_CONTENT } from './public-site-content.ts';
import { defaultSiteCopy, siteLinks } from './site-copy.ts';

export const siteCopy = PUBLIC_SITE_CONTENT.site ?? defaultSiteCopy;
export const portfolio = PUBLIC_SITE_CONTENT.portfolio;
export const siteNavigation = siteLinks(siteCopy, portfolio);
