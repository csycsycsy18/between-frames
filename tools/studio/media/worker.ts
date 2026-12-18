import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { imageChunksOnly } from './webp.ts';
import { MediaImportError } from './errors.ts';
import { displayEdge, fullEdge, imageFormats, maxPixels, type ImageFormat } from './limits.ts';

const [directory, value] = process.argv.slice(2);
if (!directory || !imageFormats.includes(value as ImageFormat) || !process.send) {
  throw new Error('The media worker requires a private staged image.');
}
const format = value as ImageFormat;
sharp.cache(false);
sharp.concurrency(1);

async function writeVariant(path: string, bytes: Buffer) {
  try {
    const file = await open(path, 'wx', 0o600);
    try {
      await file.writeFile(bytes);
      await file.sync();
    } finally { await file.close(); }
  } catch (error) {
    throw new MediaImportError('storage', 500, { cause: error });
  }
}

async function convert() {
  const input = join(directory, 'original.' + format);
  const source = () => sharp(input, { limitInputPixels: maxPixels, failOn: 'warning', pages: 1 });
  const metadata = await source().metadata();
  const { width, height } = metadata;
  if (!width || !height || metadata.format !== format || (metadata.pages ?? 1) > 1) {
    return { code: 'unsupported' };
  }
  if (width * height > maxPixels) return { code: 'pixels' };

  async function derivative(name: string, edge: number, quality: number) {
    const target = join(directory, name + '.webp');
    const bytes = await source().autoOrient().toColourspace('srgb')
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
      .webp({ quality }).toBuffer();
    const checked = await sharp(bytes, { limitInputPixels: maxPixels, failOn: 'warning' }).metadata();
    if (!imageChunksOnly(bytes) || checked.format !== 'webp' || !checked.width || !checked.height || checked.exif || checked.xmp
        || checked.iptc || checked.icc || checked.orientation || (checked.pages ?? 1) > 1) {
      throw new Error('Derivative verification failed.');
    }
    await writeVariant(target, bytes);
    return { width: checked.width, height: checked.height, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  }

  const display = await derivative('display', displayEdge, 80);
  const full = await derivative('full', fullEdge, 86);
  return { asset: { width, height, display, full } };
}

process.once('disconnect', () => process.exit(1));
const result = await convert().catch((error: unknown) => ({
  code: error instanceof MediaImportError ? error.code
    : error instanceof Error && /pixel limit/i.test(error.message) ? 'pixels' : 'decode',
}));
if (process.connected) process.send(result, () => {
  if (process.connected) {
    process.removeAllListeners('disconnect');
    process.disconnect();
  }
});
