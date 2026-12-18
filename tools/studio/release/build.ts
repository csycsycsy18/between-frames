import type { FileHandle } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { validatePublicContent } from '../content/validate-public-content.ts';
import { fullEdge, maxFileBytes, maxPixels } from '../media/limits.ts';
import { imageChunksOnly } from '../media/webp.ts';
import { buildsFrom, mediaUrl, publicImages, regularFiles, type Candidate } from './candidate.ts';
import { maxCandidateBytes, mediaName, mediaPath, readRegular, snapshotPath, sum } from './transaction.ts';

export type Step = { name: string; code: number | null; output: string };
const retain = 12_000;
// eslint-disable-next-line no-control-regex -- Remove raw terminal control characters from subprocess output.
const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/gu;

export function runCommand(root: string, name: string, command: string, args: string[], timeout = 90_000, lock?: FileHandle) {
  return new Promise<Step>((resolve) => {
    const child = spawn(command, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe', ...(lock ? [lock.fd] : [])], detached: true });
    let output = '';
    const append = (data: Buffer) => { output = (output + data.toString('utf8')).slice(-retain); };
    child.stdout?.on('data', append);
    child.stderr?.on('data', append);
    child.on('error', (error) => { output += error.message; });
    const deadline = setTimeout(() => {
      if (child.pid) {
        try { process.kill(-child.pid, 'SIGKILL'); } catch { /* The process already exited. */ }
      }
      output += '\n执行超时。';
    }, timeout);
    deadline.unref();
    child.once('close', (code) => {
      clearTimeout(deadline);
      resolve({ name, code, output: output.replace(control, '') });
    });
  });
}

// Existing visitor artwork placeholders and icon files approved as static sources.
const staticMedia = new Map([
  ['artworks/placeholders/ai-celadon-3x4.svg', '677223ee7293a9be45bc1e82aef9e1ecdfcac6570815faa8de3ce8e7118faef1'],
  ['artworks/placeholders/ai-cloister-2x3.svg', 'd872e19c78d817c67839c49fba0b38613da1bced088bd6af8a6861ea1779937d'],
  ['artworks/placeholders/ai-prism-4x5.svg', 'c8240bcc054647ddee5eadd6db1df20171cada5a7bb83ecdabfc49d470a5d231'],
  ['artworks/placeholders/ai-sanctuary-3x4.svg', '66b99b209731f6bedb74df7772cc1869caacf157a0f64d2d04bcc286b15b65dd'],
  ['artworks/placeholders/ai-solstice-1x1.svg', '2c73d64f839c19b18325473d8b8f214742a918ac339b2858c7c434cf9810964d'],
  ['artworks/placeholders/ai-vesper-16x9.svg', '55294b0a93c05558cf64af0fb2002217c1f167575011570d0891bdfdb1ab3071'],
  ['artworks/placeholders/photo-courtyard-4x5.svg', 'e150f02392fcc29421f05aec24cb5abe3bac1cd0f1cae9cbe16be483b8a6d620'],
  ['artworks/placeholders/photo-mist-fjord-16x9.svg', 'f3a615017a0b4d42f02c0feb24bad7ef999e4c11dea3678ec18e4c3d814929f7'],
  ['artworks/placeholders/photo-monolith-2x3.svg', '258fa566b33dd0c54cd72345cfbea1595b61f2cfeae725e39242d3ebadb02b8e'],
  ['artworks/placeholders/photo-silent-atrium-3x2.svg', 'ed6d1950fabc33182412969047394b23d60b7febf48e62d9ef6741e780cdd23e'],
  ['artworks/placeholders/photo-tide-1x1.svg', 'e2c2e299658f82ae4bc6fc0e15db505023ded2f9eb487e61483c366b52abe9d8'],
  ['artworks/placeholders/photo-veranda-16x9.svg', 'f230125be93474d03f677e073c4da44543f3678ae08383dc4758c3c97afb2594'],
  ['favicon.svg', '6fd45f263bf6169c2c96f51858daae0bb0ea6bfce7b778383adaea2cefe1eaaf'],
  ['icons.svg', 'b45fa506195cfcdef406ba9f0c77b36ddc1a7c224040926ec70abc2fdea7b93a'],
]);
export const isApprovedStaticMedia = (path: string, digest: string) => staticMedia.get(path) === digest;
const managedDirectory = mediaUrl.slice(1);

function checkedSnapshot(input: unknown, publicDirectory: string) {
  const result = validatePublicContent(input, publicDirectory);
  if (result.ok === false) {
    const detail = result.issues.slice(0, 15).map(({ path, message }) => path + ' · ' + message).join('\n');
    throw new Error('公开快照校验失败。\n' + detail);
  }
  return result.content;
}

async function verifyMedia(snapshot: Candidate['snapshot'], media: Candidate['media']) {
  const dimensions = new Map<string, { width: number; height: number }>();
  for (const [name, bytes] of media) {
    if (!mediaName.test(name) || bytes.length > maxFileBytes || sum(bytes) + '.webp' !== name || !imageChunksOnly(bytes)) {
      throw new Error('候选派生图的格式、摘要或元数据校验失败。');
    }
    const input = sharp(bytes, { limitInputPixels: maxPixels, failOn: 'warning' });
    const { width, height, format, pages, exif, xmp, iptc, icc, orientation } = await input.metadata();
    if (format !== 'webp' || !width || !height || Math.max(width, height) > fullEdge ||
        (pages ?? 1) > 1 || exif || xmp || iptc || icc || orientation) throw new Error('候选派生图含无效尺寸或元数据。');
    await input.stats();
    dimensions.set(name, { width, height });
  }
  const referenced = new Set<string>();
  for (const image of publicImages(snapshot)) {
    if (!image.path.startsWith(mediaUrl)) {
      if (!staticMedia.has(image.path.slice(1))) throw new Error('公开快照引用了未批准的媒体。');
      continue;
    }
    const name = image.path.slice(mediaUrl.length);
    const size = dimensions.get(name);
    if (!size || !image.alt?.trim() || (image.width !== undefined && image.width !== size.width) ||
        (image.height !== undefined && image.height !== size.height)) throw new Error('公开图片缺少派生图、实际尺寸或必填替代文字。');
    referenced.add(name);
  }
  if (referenced.size !== media.size) throw new Error('候选包附带了未被公开快照引用的图片。');
}

export async function readPublicBuild(root: string, publicDirectory: string) {
  const snapshotBytes = await readRegular(join(root, snapshotPath));
  if (!snapshotBytes) throw new Error('公开快照缺失。');
  let input: unknown;
  try { input = JSON.parse(snapshotBytes.toString('utf8')); }
  catch { throw new Error('公开快照 JSON 无效。'); }
  const snapshot = checkedSnapshot(input, publicDirectory);
  const media: Candidate['media'] = new Map();
  let bytes = 0;
  for (const { path } of publicImages(snapshot)) {
    if (!path.startsWith(mediaUrl)) continue;
    const name = path.slice(mediaUrl.length);
    if (!mediaName.test(name)) throw new Error('公开快照引用了未批准的媒体路径。');
    if (media.has(name)) continue;
    const content = await readRegular(join(publicDirectory, managedDirectory, name), maxFileBytes);
    if (!content) throw new Error('公开快照引用的受管派生图缺失。');
    bytes += content.length;
    if (bytes > maxCandidateBytes) throw new Error('公开派生图总大小超过候选上限。');
    media.set(name, content);
  }
  await verifyMedia(snapshot, media);
  return { media, snapshotDigest: sum(snapshotBytes) };
}

export async function isolated(candidate: Candidate, root: string) {
  const directory = await mkdtemp(join(tmpdir(), 'studio-release-'));
  const close = () => rm(directory, { recursive: true, force: true });
  try {
    const skip = (path: string) => path === snapshotPath ||
      (path.startsWith(mediaPath + '/') && mediaName.test(path.slice(mediaPath.length + 1)));
    const files = (await Promise.all(buildsFrom.map((path) => regularFiles(root, path, skip)))).flat();
    for (const path of files) {
      const data = await readRegular(join(root, path));
      if (!data) throw new Error('构建输入已经变化。');
      const filename = join(directory, path);
      await mkdir(join(filename, '..'), { recursive: true });
      await writeFile(filename, data, { flag: 'wx' });
    }
    const modules = join(directory, 'node_modules');
    await mkdir(modules);
    // Use the installed lockfile dependencies and keep generated caches inside the isolated build.
    for (const entry of await readdir(join(root, 'node_modules'))) {
      if (entry.startsWith('.') && entry !== '.bin' && entry !== '.package-lock.json') continue;
      await symlink(join(root, 'node_modules', entry), join(modules, entry));
    }
    await mkdir(join(directory, mediaPath), { recursive: true });
    for (const [name, bytes] of candidate.media) {
      if (!mediaName.test(name)) throw new Error('候选派生图路径无效。');
      await writeFile(join(directory, mediaPath, name), bytes, { flag: 'wx' });
    }
    const snapshot = checkedSnapshot(candidate.snapshot, join(directory, 'public'));
    await verifyMedia(snapshot, candidate.media);
    await mkdir(join(directory, 'src/content/public'), { recursive: true });
    await writeFile(join(directory, snapshotPath), snapshotBytes(snapshot), { flag: 'wx' });
    return { directory, close, snapshot };
  } catch (error) {
    await close();
    throw error;
  }
}

export function snapshotBytes(snapshot: Candidate['snapshot']) {
  return Buffer.from(JSON.stringify(snapshot, null, 2) + '\n');
}

const mediaExtension = /\.(?:apng|avif|bmp|gif|heic|heif|ico|jpeg|jpg|png|svgz?|tiff?|webp|aac|flac|m4[av]|mp[34]|ogg|wav|webm|mov|mpeg|mpg)$/iu;

function hasMediaSignature(bytes: Buffer) {
  const header = bytes.subarray(0, 16);
  const raw = header.toString('latin1');
  return raw.startsWith('\xff\xd8\xff') || raw.startsWith('\x89PNG\r\n\x1a\n') ||
    /^(?:GIF87a|GIF89a|II\*\0|MM\0\*|BM|ID3|OggS|fLaC)/u.test(raw) ||
    (raw.startsWith('RIFF') && ['WEBP', 'WAVE', 'AVI '].includes(raw.slice(8, 12))) ||
    raw.slice(4, 8) === 'ftyp' ||
    /^\s*(?:(?:<\?xml[^>]*\?>|<!--[\s\S]*?-->)\s*)*<svg[\s>]/iu.test(bytes.toString('utf8', 0, 4096));
}

type OutputChecks = {
  generated?: ReadonlySet<string>;
  privateText?: ReadonlySet<string>;
  privateHashes?: ReadonlySet<string>;
};

export async function scanPublicOutput(directory: string, media: Candidate['media'],
  { generated, privateText = new Set(), privateHashes = new Set() }: OutputChecks = {}) {
  const files = (await Promise.all((await readdir(directory)).map((name) => regularFiles(directory, name)))).flat();
  if (!files.includes('index.html') || !files.some((path) => path.endsWith('.js'))) throw new Error('静态构建缺少访客入口。');
  const remaining = new Set(media.keys());
  const markers = [...privateText].map((value) => [...new Set([value, JSON.stringify(value).slice(1, -1),
    value.replaceAll('<', '&lt;').replaceAll('>', '&gt;')])]);
  for (const path of files) {
    const bytes = await readRegular(join(directory, path));
    if (!bytes) throw new Error('静态产物文件无法读取。');
    const digest = sum(bytes);
    if (privateHashes.has(digest) || /(?:^|\/)(?:\.env(?:\.|$)|draft(?:\.|\/)|original\.|[^/]+\.(?:map|bfs-backup)$)/iu.test(path)) {
      throw new Error('静态产物含私有源文件或调试数据。');
    }
    if (path.startsWith(managedDirectory)) {
      const name = path.slice(managedDirectory.length);
      if (!remaining.delete(name) || digest + '.webp' !== name) {
        throw new Error('静态产物有未批准或损坏的受管派生图。');
      }
    } else if (staticMedia.has(path) || mediaExtension.test(path) || hasMediaSignature(bytes)) {
      if (!isApprovedStaticMedia(path, digest)) throw new Error('静态产物含未批准的媒体。');
    } else if (generated && !generated.has(path)) {
      throw new Error('静态产物含未批准的静态文件。');
    }
    if (/\.(?:json|html|js|css|svg|txt)$/iu.test(path)) {
      const text = bytes.toString('utf8');
      if (markers.some((variants) => variants.some((marker) => text.includes(marker)))) {
        throw new Error('静态产物命中私有草稿内容。');
      }
    }
  }
  if (remaining.size) throw new Error('静态构建遗漏公开派生图。');
  return '已扫描 ' + files.length + ' 个静态文件并核对 ' + media.size + ' 张受管派生图。';
}

export function scanDist(directory: string, candidate: Candidate, privateText: Set<string>, privateHashes: Set<string>) {
  return scanPublicOutput(join(directory, 'dist'), candidate.media, { privateText, privateHashes });
}
