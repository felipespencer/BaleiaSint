// Servidor estático mínimo: node servir.mjs → http://localhost:9346
import http from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const porta = Number(process.argv[2]) || 9346;
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8', '.ico': 'image/x-icon',
};

async function gravar(req, res, url) {
  const nome = url.searchParams.get('nome') || '';
  if (!/^[a-z0-9][a-z0-9-_.]*\.wav$/.test(nome)) { res.writeHead(400); return res.end('nome inválido'); }
  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  const corpo = Buffer.concat(partes);
  const pasta = path.join(raiz, 'demos');
  await mkdir(pasta, { recursive: true });
  await writeFile(path.join(pasta, nome), corpo);
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ arquivo: 'demos/' + nome, bytes: corpo.length }));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'POST' && url.pathname === '/gravar') return await gravar(req, res, url);
    let caminho = decodeURIComponent(url.pathname);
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
