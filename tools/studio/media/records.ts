import { z } from 'zod';
import { imageFormats } from './limits.ts';

export const digestSchema = z.string().regex(/^[a-f0-9]{64}$/);
const positive = z.int().positive();
const dimensions = { width: positive, height: positive };
const variantSchema = z.strictObject({ ...dimensions, bytes: positive, sha256: digestSchema });
export const imageResultSchema = z.strictObject({
  width: positive, height: positive,
  display: variantSchema, full: variantSchema,
});
export const mediaRecordSchema = imageResultSchema.extend({
  schemaVersion: z.literal(1),
  id: digestSchema,
  format: z.enum(imageFormats),
  bytes: positive,
  importedAt: z.iso.datetime(),
});
export type MediaRecord = z.infer<typeof mediaRecordSchema>;
export type ImageResult = z.infer<typeof imageResultSchema>;
