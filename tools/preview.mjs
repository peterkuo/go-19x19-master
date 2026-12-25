import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preparePreview } from './prepare-preview.mjs';

export const ALLOWED_PREVIEW_RE = /^(index\.html|offline\.html|versions\.js|history\/(?:index\.json|v\d{3,}\.html)|LICENSE|download\.js|style\.css|engine\.js|lite-ai\.js|ai\.js|classics\.js|qr\.js|pvp\.js|app\.js|version\.js|locales\.js|site\.js|sitemap\.xml|sw\.js|manifest\.webmanifest|icons\/app-\d+\.png|vendor\/katago\/(?:katago-net\.js|kata1-b6c96\.fp16\.bin|NOTICE\.txt|b20c256\/(?:manifest\.json|part\d{2}\.bin)))$/;

export function isAllowedPreviewFile(file) {
  return ALLOWED_PREVIEW_RE.test(file);
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};
const port = Number(process.argv[2] || 4196);
const lanIdx = process.argv.indexOf('--lan');
const host = lanIdx >= 0 ? (process.argv[lanIdx + 1] || '0.0.0.0') : '127.0.0.1';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log('Preview', preparePreview());
  createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(data);
        return;
      } catch { /* Report missing assets below. */ }
    }
    res.writeHead(404).end();
  }).listen(port, host, () => console.log(`http://${host}:${port}`));
}
