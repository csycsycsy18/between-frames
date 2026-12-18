import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { regularFiles } from './candidate.ts';
import { readRegular } from './transaction.ts';

const localhost = '127.0.0.1';
const types: Record<string, string> = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', avif: 'image/avif', png: 'image/png',
  gif: 'image/gif', woff2: 'font/woff2', ico: 'image/x-icon',
};

export async function servePrivatePreview(directory: string, revision: string) {
  const paths = new Set(await regularFiles(directory, 'dist'));
  const launch = '/open/' + randomBytes(32).toString('hex');
  const secret = Buffer.from(randomBytes(32).toString('hex'));
  const hostname = 'studio-' + randomBytes(16).toString('hex') + '.localhost';
  const cookie = 'studio-preview';
  const lifetime = 1800;
  let available = Date.now() + 300_000;
  let expires = 0;
  let host = '';
  const server = createServer({ requestTimeout: 10000, headersTimeout: 5000 }, (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    if (request.socket.remoteAddress !== localhost || host !== request.headers.host ||
        !['GET', 'HEAD'].includes(request.method ?? '')) {
      response.writeHead(403).end();
      return;
    }
    const path = request.url?.split('?')[0];
    if (path === launch && request.method === 'GET' && Date.now() <= available &&
        request.headers['sec-fetch-dest'] !== 'iframe') {
      available = 0;
      expires = Date.now() + lifetime * 1000;
      // Commit an origin-local page before navigating so the Strict cookie survives a cross-site launch.
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8',
        'Set-Cookie': cookie + '=' + secret.toString() + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + lifetime,
      }).end('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/"><title>私有预览</title><a href="/">继续打开预览</a>');
      return;
    }
    const value = request.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(cookie + '='));
    const provided = Buffer.from(value?.slice(cookie.length + 1) ?? '');
    if (Date.now() >= expires || provided.length !== secret.length || !timingSafeEqual(provided, secret) ||
        request.headers['sec-fetch-site'] === 'cross-site') {
      response.writeHead(401).end('Studio preview session required');
      return;
    }
    const file = 'dist' + (path === '/' ? '/index.html' : path ?? '');
    if (!paths.has(file)) { response.writeHead(404).end(); return; }
    void readRegular(join(directory, file)).then((bytes) => {
      if (!bytes) { response.writeHead(404).end(); return; }
      const extension = file.split('.').at(-1) ?? '';
      response.setHeader('Content-Type', types[extension] ?? 'application/octet-stream');
      if (request.method === 'HEAD') { response.end(); return; }
      if (file === 'dist/index.html') {
        const banner = '<aside role="note" style="position:fixed;z-index:99999;top:0;right:0;padding:6px 12px;background:#24252d;color:white;font:13px system-ui">私有预览 · ' +
          revision.replace(/[^a-z0-9-]/gu, '') + '</aside>';
        response.end(bytes.toString('utf8').replace('</body>', banner + '</body>'));
      } else {
        response.end(bytes);
      }
    }).catch(() => response.writeHead(500).end());
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, localhost, () => { server.off('error', reject); resolve(); });
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('私有预览无法绑定环回地址。');
  host = hostname + ':' + address.port;
  return {
    url: 'http://' + host + launch,
    close: () => new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
  };
}
