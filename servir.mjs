// Servidor estático mínimo: node servir.mjs → http://localhost:9346
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const porta = Number(process.argv[2]) || 9346;
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8', '.ico': 'image/x-icon',
};

http.createServer(async (req, res) => {
  try {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = path.normalize(path.join(raiz, caminho));
    if (!arquivo.startsWith(raiz)) { res.writeHead(403); return res.end('fora da pasta'); }
    const info = await stat(arquivo).catch(() => null);
    if (!info || !info.isFile()) { res.writeHead(404); return res.end('não achei ' + caminho); }
    res.writeHead(200, { 'content-type': tipos[path.extname(arquivo)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(arquivo));
  } catch (e) {
    res.writeHead(500); res.end(String(e));
  }
}).listen(porta, '127.0.0.1', () => console.log(`MPK mini em http://localhost:${porta}/`));
