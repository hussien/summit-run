// Serves the game on http://localhost:8080. Another port: node tools/serve.mjs 3000
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../game', import.meta.url)), port = +process.argv[2] || 8080, types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg' };
http.createServer((req, res) => {
  let name; try { name = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  const file = path.join(root, name.endsWith('/') ? name + 'index.html' : name); if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (error, data) => { res.writeHead(error ? 404 : 200, { 'content-type': types[path.extname(file)] || 'text/plain', 'cache-control': 'no-store' }); res.end(error ? 'Not found' : data); });
}).listen(port, () => console.log(`Summit Run: http://localhost:${port}`));
