export interface PortfolioImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface PublicProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  details: string;
  featured: boolean;
  stack?: string;
  role?: string;
  repository?: string;
  cover?: PortfolioImage;
  screenshots: PortfolioImage[];
}

export const experienceCategories = ['education', 'competition', 'certification', 'internship', 'open-source', 'milestone', 'other'] as const;
export type ExperienceCategory = (typeof experienceCategories)[number];

export interface PublicExperience {
  id: string;
  title: string;
  category: ExperienceCategory;
  summary: string;
  details: string;
  role?: string;
  organization?: string;
  started?: string;
  ended?: string;
}

export interface PublicPortfolio {
  projects: PublicProject[];
  experiences: PublicExperience[];
}

export function isRepositoryUrl(value: string) {
  if (!/^https?:\/\/[^/]/i.test(value) || /\s|\\/u.test(value)) return false;
  try {
    const url = new URL(value);
    return url.hostname !== '' && url.username === '' && url.password === '';
  } catch {
    return false;
  }
}
