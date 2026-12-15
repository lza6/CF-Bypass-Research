// Minimal static server for the exported site (local acceptance and load tests).
// Usage: node scripts/serve-static.mjs [port] [dir]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const PORT = Number(process.argv[2] || 3101);
const ROOT = resolve(process.argv[3] || 'out');
const PREFIX = (process.argv[4] || '').replace(/\/+$/, '');

// Guard the acceptance workflow: deploying leaves out/ built with a basePath,
// and serving that at the origin looks like an unstyled page (unstyled pages
// then fail 320/overflow tests for the wrong reason). Refuse to serve it.
if (!PREFIX && existsSync(join(ROOT, 'index.html'))) {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  if (/src="\/[^/"']+\/_next\//.test(html)) {
    console.error(
      'serve-static: out/ is a basePath build (assets under /<prefix>/_next). Rebuild with an empty SITE_BASE_PATH before local acceptance.',
    );
    process.exit(1);
  }
}
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent((request.url || '/').split('?')[0]);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (PREFIX) {
    if (pathname === PREFIX) {
      response.writeHead(301, { location: `${PREFIX}/` }).end();
      return;
    }
    if (!pathname.startsWith(`${PREFIX}/`)) {
      response.writeHead(404).end();
      return;
    }
    pathname = pathname.slice(PREFIX.length);
  }
  let file = normalize(join(ROOT, pathname));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    response.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    const notFound = join(ROOT, '404.html');
    if (existsSync(notFound)) {
      response.writeHead(404, { 'content-type': TYPES['.html'] });
      const stream = createReadStream(notFound);
      stream.on('error', () => response.destroy());
      stream.pipe(response);
    } else {
      response.writeHead(404).end();
    }
    return;
  }
  const size = statSync(file).size;
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] || 'application/octet-stream',
    'content-length': size,
  });
  const stream = createReadStream(file);
  // out/ 被重建或文件不可读时，没有 error 监听会让整个 server 进程退出。
  stream.on('error', () => response.destroy());
  stream.pipe(response);
}).listen(PORT, '127.0.0.1', () => console.log(`serve-static: http://127.0.0.1:${PORT} -> ${ROOT}`));
