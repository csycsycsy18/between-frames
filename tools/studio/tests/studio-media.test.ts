import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, open, readdir, readFile, rm, writeFile, type FileHandle } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test, type TestContext } from 'node:test';
import sharp from 'sharp';
import { createMediaLibrary, type MediaProcessor } from '../media/library.ts';

async function fixture(t: TestContext, processImage?: MediaProcessor) {
  const root = await mkdtemp(join(tmpdir(), 'studio-media-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return { root, media: createMediaLibrary(root, processImage) };
}

function sample(width = 3200, height = 1800) {
  return sharp({ create: { width, height, channels: 3, background: '#879e92' } }).jpeg()
    .withMetadata({ orientation: 6 }).withExifMerge({ IFD3: {
      GPSLatitudeRef: 'N', GPSLatitude: '1/1 2/1 3/1',
      GPSLongitudeRef: 'E', GPSLongitude: '4/1 5/1 6/1',
    } }).toBuffer();
}

test('keeps the exact private original, follows EXIF orientation, strips metadata, and deduplicates', async (t) => {
  const { root, media } = await fixture(t);
  const source = await sample();
  const input = await sharp(source).metadata();
  assert.equal(input.orientation, 6);
  assert.ok(input.exif?.includes(Buffer.from([0x25, 0x88])) || input.exif?.includes(Buffer.from([0x88, 0x25])));
  const ingest = () => media.import(Readable.from([source]), 'jpg', new AbortController().signal);
  const [first, second] = await Promise.all([ingest(), ingest()]);
  assert.equal(first.asset.id, createHash('sha256').update(source).digest('hex'));
  assert.equal(first.asset.id, second.asset.id);
  assert.deepEqual([first.duplicate, second.duplicate].sort(), [false, true]);
  const directory = join(root, 'media', first.asset.id);
  assert.deepEqual(await readFile(join(directory, 'original.jpeg')), source);
  assert.deepEqual([first.asset.display.width, first.asset.display.height], [900, 1600]);
  assert.deepEqual([first.asset.full.width, first.asset.full.height], [1800, 3200]);
  for (const kind of ['display', 'full'] as const) {
    const output = await readFile(join(directory, kind + '.webp'));
    const metadata = await sharp(output).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.xmp, undefined);
    assert.equal(metadata.orientation, undefined);
    assert.equal(createHash('sha256').update(output).digest('hex'), first.asset[kind].sha256);
  }
  assert.deepEqual(await readdir(join(root, 'media')), [first.asset.id]);
  assert.equal((await createMediaLibrary(root).list()).length, 1);
});

test('rejects disguised files, incorrect extensions, and byte and pixel limits', async (t) => {
  const { root, media } = await fixture(t);
  const signal = new AbortController().signal;
  await assert.rejects(media.import(Readable.from([Buffer.from('<svg/>')]), 'png', signal), { code: 'unsupported' });
  await assert.rejects(media.import(Readable.from([await sample(20, 10)]), 'png', signal), { code: 'extension' });
  const block = Buffer.alloc(1024 * 1024);
  await assert.rejects(media.import(Readable.from(Array.from({ length: 41 }, () => block)), 'png', signal), { code: 'size' });
  const large = await sharp({ create: { width: 10000, height: 6100, channels: 3, background: '#879e92' } }).png().toBuffer();
  await assert.rejects(media.import(Readable.from([large]), 'png', signal), { code: 'pixels' });
  assert.deepEqual(await readdir(join(root, 'media')), []);
});

test('bounds concurrent imports and leaves no published records after cancellation', async (t) => {
  let started = 0;
  let release!: () => void;
  const reached = new Promise<void>((resolve) => { release = resolve; });
  const processor: MediaProcessor = async (_directory, _format, signal) => {
    started++;
    if (started === 2) release();
    return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  };
  const { root, media } = await fixture(t, processor);
  const jpg = await sample(20, 10);
  const controllers = [new AbortController(), new AbortController()];
  const jobs = controllers.map((controller) => media.import(Readable.from([jpg]), 'jpg', controller.signal));
  const cancelled = Promise.allSettled(jobs);
  await reached;
  await assert.rejects(media.import(Readable.from([jpg]), 'jpg', new AbortController().signal), { code: 'busy' });
  controllers.forEach((controller) => controller.abort());
  assert.ok((await cancelled).every((job) => job.status === 'rejected'));
  assert.deepEqual(await readdir(join(root, 'media')), []);
});

test('valid PNG and WebP imports keep aspect and do not upscale', async (t) => {
  const { media } = await fixture(t);
  for (const format of ['png', 'webp'] as const) {
    const bytes = await sharp({ create: { width: 64, height: 44, channels: 4, background: '#879e9280' } }).toFormat(format).toBuffer();
    const result = await media.import(Readable.from([bytes]), format, new AbortController().signal);
    assert.equal(result.asset.format, format);
    assert.deepEqual([result.asset.display.width, result.asset.display.height], [64, 44]);
    assert.deepEqual([result.asset.full.width, result.asset.full.height], [64, 44]);
  }
});

test('cancelling the real worker after spawn closes it and removes the staged original', async (t) => {
  const { root, media } = await fixture(t);
  const controller = new AbortController();
  const fork = childProcess.fork;
  let spawned: childProcess.ChildProcess | undefined;
  const instrument = t.mock.method(childProcess, 'fork', (modulePath: string | URL, args: readonly string[], options: childProcess.ForkOptions) => {
    const child = fork(modulePath, args, options);
    spawned = child;
    child.once('spawn', () => controller.abort());
    return child;
  });
  syncBuiltinESMExports();
  try {
    await assert.rejects(media.import(Readable.from([await sample(100, 60)]), 'jpg', controller.signal), { name: 'AbortError' });
    assert.ok(spawned?.signalCode === 'SIGKILL' || spawned?.exitCode !== null && spawned?.exitCode !== undefined);
    assert.deepEqual(await readdir(join(root, 'media')), []);
  } finally {
    instrument.mock.restore();
    syncBuiltinESMExports();
  }
});

test('startup removes only marked abandoned staging and leaves other files alone', async (t) => {
  const { root, media } = await fixture(t);
  const directory = join(root, 'media');
  const owned = join(directory, '.incoming-Aa1234');
  const unknown = join(directory, '.incoming-By1234');
  await mkdir(directory, { mode: 0o700 });
  await mkdir(owned, { mode: 0o700 });
  await mkdir(unknown, { mode: 0o700 });
  await writeFile(join(owned, '.studio-media-staging'), '.incoming-Aa1234', { mode: 0o600 });
  await writeFile(join(owned, 'incoming'), 'synthetic private staging');
  assert.deepEqual(await media.list(), []);
  assert.deepEqual(await readdir(directory), ['.incoming-By1234']);
});

test('duplicate results require the media directory to be durable', async (t) => {
  const { root, media } = await fixture(t);
  const png = await sharp({ create: { width: 24, height: 18, channels: 3, background: '#879e92' } }).png().toBuffer();
  const ingest = () => media.import(Readable.from([png]), 'png', new AbortController().signal);
  const first = await ingest();
  const handle = await open(join(root, 'media'), 'r');
  const ino = (await handle.stat()).ino;
  const prototype = Object.getPrototypeOf(handle) as { sync(this: FileHandle): Promise<void> };
  const sync = prototype.sync;
  await handle.close();
  const fault = t.mock.method(prototype, 'sync', async function(this: FileHandle) {
    if ((await this.stat()).ino === ino) throw new Error('controlled directory sync failure');
    return sync.call(this);
  });
  try {
    await assert.rejects(ingest(), /controlled directory sync failure/);
  } finally { fault.mock.restore(); }
  const duplicate = await ingest();
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.asset.id, first.asset.id);
});
