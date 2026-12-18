import { request, type IncomingMessage, type ServerResponse } from 'node:http';

const targets = new Map<string, URL>();

export function previewLink(result: unknown, kind: 'draft' | 'visitor') {
  if (!result || typeof result !== 'object' || !('url' in result) || typeof result.url !== 'string') {
    throw new Error('Missing preview URL');
  }
  const url = new URL(result.url);
  const valid = kind === 'draft'
    ? /^studio-[a-f0-9]{32}\.localhost$/.test(url.hostname) && /^\/open\/[a-f0-9]{64}$/.test(url.pathname)
    : url.hostname === '127.0.0.1' && url.pathname === '/';
  if (!valid || url.protocol !== 'http:' || !url.port) throw new Error('Invalid preview origin');
  targets.set(kind, url);
  return { ...result, url: '/preview/' + kind + url.pathname };
}

export function servePreview(req: IncomingMessage, res: ServerResponse) {
  const match = /^\/preview\/(draft|visitor)(\/[^?]*)/.exec(req.url ?? '');
  const target = match && targets.get(match[1]);
  if (!match || !target || req.method !== 'GET') return res.writeHead(404).end();
  const path = match[2];
  const prefix = '/preview/' + match[1];
  if (path !== '/' && path !== target.pathname &&
      !/^\/(?:assets\/|artworks\/|media\/studio\/|favicon\.svg$|icons\.svg$)[a-zA-Z0-9._/-]*$/.test(path)) {
    return res.writeHead(404).end();
  }
  if (path.includes('..')) return res.writeHead(404).end();
  const cookie = req.headers.cookie?.split(';').map(c => c.trim())
    .find(c => /^studio-preview=[a-f0-9]{64}$/.test(c));
  const upstream = request({
    hostname: '127.0.0.1', port: target.port, path,
    headers: { host: target.host, ...(cookie && match[1] === 'draft' ? { cookie } : {}) },
  }, response => {
    const type = response.headers['content-type'] ?? 'application/octet-stream';
    res.statusCode = response.statusCode ?? 502;
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    const session = response.headers['set-cookie']?.[0];
    if (session && match[1] === 'draft') {
      res.setHeader('Set-Cookie', session.replace('Path=/', 'Path=/preview/draft/; Secure'));
    }
    if (!/html|javascript|text\/css/.test(type)) return response.pipe(res);
    let body = '';
    response.setEncoding('utf8');
    response.on('data', chunk => { body += chunk; });
    response.on('end', () => res.end(body
      .replace(/(["'`(])\/(assets\/|artworks\/|media\/studio\/|favicon\.svg|icons\.svg)/g, '$1' + prefix + '/$2')
      .replace('content="0;url=/"', 'content="0;url=' + prefix + '/"')
      .replace('href="/">继续打开预览', 'href="' + prefix + '/">继续打开预览')));
  });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  upstream.setTimeout(15000, () => upstream.destroy());
  upstream.end();
}
