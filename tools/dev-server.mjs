// Local development server: serves the web game and runs the same api/ functions Vercel runs.
//   node tools/dev-server.mjs [port]
// Storage is in memory (lost on restart) unless BLOB_READ_WRITE_TOKEN is set, in which case
// the real private Vercel Blob store is used.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MemoryStore } from '../apps/web-prototype/api/_lib/store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../apps/web-prototype');
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
if (!process.env.BLOB_READ_WRITE_TOKEN) globalThis.__afterlifeStore = new MemoryStore();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.css': 'text/css' };

async function api(req, res, name) {
  if (!/^[a-z]+$/.test(name)) { res.writeHead(404).end(); return; }
  let mod;
  try { mod = await import(pathToFileURL(path.join(ROOT, 'api', name + '.js')).href); } catch { res.writeHead(404).end(); return; }
  const handler = mod[req.method];
  if (!handler) { res.writeHead(405, { allow: Object.keys(mod).filter((k) => /^[A-Z]+$/.test(k)).join(', ') }).end(); return; }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  headers.set('x-forwarded-for', req.socket.remoteAddress || 'local');
  const request = new Request(`http://localhost:${PORT}${req.url}`, { method: req.method, headers, body: chunks.length && !['GET', 'HEAD'].includes(req.method) ? Buffer.concat(chunks) : undefined });
  const response = await handler(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const m = /^\/api\/([^/]+)$/.exec(url.pathname);
    if (m) return await api(req, res, m[1]);
    let p = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!p.startsWith(ROOT) || p.includes(`${path.sep}api${path.sep}`)) { res.writeHead(404).end(); return; }
    if ((await stat(p).catch(() => null))?.isDirectory()) p = path.join(p, 'index.html');
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }).end(body);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(String(e.code || 'error'));
  }
}).listen(PORT, () => console.log(`AFTERLIFE dev server on http://localhost:${PORT} (storage: ${globalThis.__afterlifeStore ? 'memory' : 'Vercel Blob'})`));
