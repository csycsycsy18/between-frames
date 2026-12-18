export const maxFileBytes = 40 * 1024 * 1024;
export const maxPixels = 60_000_000;
export const maxBatchFiles = 20;
export const maxConcurrentImports = 2;
export const displayEdge = 1600;
export const fullEdge = 3200;

export const imageFormats = ['jpeg', 'png', 'webp'] as const;
export type ImageFormat = (typeof imageFormats)[number];

export function formatFromExtension(extension: string): ImageFormat | undefined {
  if (extension === 'jpg' || extension === 'jpeg') return 'jpeg';
  if (extension === 'png' || extension === 'webp') return extension;
  return undefined;
}
