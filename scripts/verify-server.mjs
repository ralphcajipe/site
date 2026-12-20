import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const HOST = '127.0.0.1';
const DEFAULT_PORT = 8080;
const SMOKE = process.argv.includes('--smoke');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

function createServer() {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0].split('#')[0];
    const rel = rawUrl === '/' ? 'index.html' : rawUrl.replace(/^\/+/, '');
    const filePath = path.resolve(ROOT, rel);
    if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, 'index.html')) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        const notFoundPath = path.join(ROOT, '404.html');
        fs.readFile(notFoundPath, (nfErr, nfData) => {
          if (nfErr) {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }
          res.writeHead(404, { 'Content-Type': MIME_TYPES['.html'] });
          res.end(nfData);
        });
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      res.end(data);
    });
  });
}

function collectLocalAssets() {
  const pages = fs
    .readdirSync(ROOT)
    .filter((name) => name.toLowerCase().endsWith('.html'))
    .sort();
  const assets = new Set();

  for (const page of pages) {
    const content = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const regex = /\b(?:href|src)="([^"]+)"/gi;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const value = match[1].trim();
      if (
        !value ||
        value.startsWith('http://') ||
        value.startsWith('https://') ||
        value.startsWith('mailto:') ||
        value.startsWith('tel:') ||
        value.startsWith('#') ||
        value.startsWith('data:') ||
        value.startsWith('//')
      ) {
        continue;
      }
      assets.add(value.split('#')[0].split('?')[0]);
    }
  }

  return { pages, assets: [...assets].sort() };
}

async function runSmoke() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, HOST, resolve));
  const { port } = server.address();
  const baseUrl = `http://${HOST}:${port}`;

  const { pages, assets } = collectLocalAssets();
  const targets = [...new Set([...pages, ...assets])];
  const failures = [];
  let textBytes = 0;
  let imageBytes = 0;
  let imageCount = 0;

  try {
    for (const target of targets) {
      const url = `${baseUrl}/${target}`;
      const res = await fetch(url);
      const body = await res.arrayBuffer();
      const contentType = res.headers.get('content-type') || '';
      const ext = path.extname(target).toLowerCase();

      if (res.status !== 200) {
        failures.push(`HTTP ${res.status} for ${target}`);
        continue;
      }
      if (MIME_TYPES[ext] && !contentType.startsWith(MIME_TYPES[ext].split(';')[0])) {
        failures.push(`Unexpected Content-Type "${contentType}" for ${target}`);
      }
      if (ext === '.html' || ext === '.css' || ext === '.js') {
        textBytes += body.byteLength;
      } else if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico'].includes(ext)) {
        imageBytes += body.byteLength;
        imageCount += 1;
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  if (failures.length > 0) {
    console.error(`SMOKE FAILED: ${failures.length} failure(s).`);
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  const textKb = (textBytes / 1024).toFixed(1);
  const imageMb = (imageBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `SMOKE OK: ${targets.length} route(s)/asset(s) returned 200 (${textKb} KB HTML/CSS/JS, ${imageCount} images / ${imageMb} MB).`
  );
}

if (SMOKE) {
  runSmoke().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  const port = Number(process.env.PORT || DEFAULT_PORT);
  const server = createServer();
  server.listen(port, HOST, () => {
    console.log(`Serving ${ROOT} at http://${HOST}:${port}`);
  });
}
