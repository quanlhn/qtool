import { createServer, request } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const root = resolve(dist, process.env['DIST_DIR'] ?? 'personal-toolbox/browser');
if (!root.startsWith(dist + sep)) throw new Error('DIST_DIR must stay inside frontend/dist');
const port = Number(process.env['PORT'] ?? 14200);
// API_ORIGIN (e.g. http://localhost:8080) proxies /api for e2e runs; without it /api answers 503 so public pages still work (FR-01-A07).
const apiOrigin = process.env['API_ORIGIN'] ? new URL(process.env['API_ORIGIN']) : null;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  if ((req.url ?? '').startsWith('/api/')) {
    if (!apiOrigin) { res.writeHead(503, { 'Content-Type': 'application/json' }).end(JSON.stringify({ code: 'INTERNAL_ERROR', message: 'Máy chủ API chưa chạy.', fieldErrors: [] })); return; }
    const upstream = request({ host: apiOrigin.hostname, port: apiOrigin.port, method: req.method, path: req.url, headers: { ...req.headers, host: apiOrigin.host } }, reply => {
      res.writeHead(reply.statusCode ?? 502, reply.headers); reply.pipe(res);
    });
    upstream.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ code: 'INTERNAL_ERROR', message: 'Không kết nối được API.', fieldErrors: [] })); });
    req.pipe(upstream);
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    let file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    try { if (!(await stat(file)).isFile()) file = resolve(root, 'index.html'); }
    catch { file = resolve(root, 'index.html'); }
    const body = await readFile(file);
    const hashedJs = /[.-][A-Za-z0-9_-]{8,}\.js$/.test(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': hashedJs ? 'public, max-age=31536000, immutable' : 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404).end(); }
});
server.listen(port, '127.0.0.1', () => console.log('Production SPA: http://127.0.0.1:' + port));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
