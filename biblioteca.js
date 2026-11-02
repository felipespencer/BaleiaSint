// Biblioteca de sons importados: guarda os bytes originais no IndexedDB deste navegador. Nada vai para o servidor.
import { MAX_SEGUNDOS, lerTaxa } from './sampler-calculos.js';

const BANCO = 'baleia.sons', LOJA = 'sons';
// Taxa de decodificação fixa: decodificar não pode depender do AudioContext, que só nasce no clique de "Ligar som".
const TAXA_DECODIFICAR = 48000;

let aberto = null;
function abrir() {
  if (!aberto) {
    aberto = new Promise((ok, erro) => {
      const r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(LOJA, { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { aberto = null; erro(r.error); };
    });
  }
  return aberto;
}

function pedido(modo, faz) {
  return abrir().then((db) => new Promise((ok, erro) => {
    const t = db.transaction(LOJA, modo), r = faz(t.objectStore(LOJA));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => erro(t.error);
  }));
}

/** Transforma bytes em som; lança Error com mensagem para a tela se não servir. */
export async function decodificar(bytes) {
  const ctx = new OfflineAudioContext(2, 1, TAXA_DECODIFICAR);
  let buffer;
  // decodeAudioData esvazia o ArrayBuffer recebido: vai uma cópia
  try { buffer = await ctx.decodeAudioData(bytes.slice(0)); } catch { throw new Error('não consegui ler esse arquivo como áudio'); }
  if (buffer.duration > MAX_SEGUNDOS) throw new Error(`o som tem ${Math.round(buffer.duration)} s; o limite é ${MAX_SEGUNDOS} s`);
  if (!buffer.length) throw new Error('o arquivo não tem áudio');
  return buffer;
}

/** Decodifica primeiro e só grava se deu certo, para um arquivo ruim nunca entrar na biblioteca. */
export async function importar(nome, bytes) {
  const buffer = await decodificar(bytes);
  const taxa = lerTaxa(bytes);
  const id = await pedido('readwrite', (l) => l.add({ nome, bytes, taxa, dur: buffer.duration, criado: Date.now() }));
  return { id, nome, taxa, buffer, root: null, forjado: false };
}

/** Guarda um som gerado aqui, com a nota em que ele sai na altura original. Com pais, é um forjado; sem, um som de partida. */
export async function guardarForjado(nome, bytes, root, pais) {
  const buffer = await decodificar(bytes);
  const taxa = lerTaxa(bytes);
  const id = await pedido('readwrite', (l) => l.add({ nome, bytes, taxa, dur: buffer.duration, criado: Date.now(), forjado: !!pais, root, pais }));
  return { id, nome, taxa, buffer, root, forjado: !!pais };
}

/** Todos os sons, sem os bytes, do mais novo para o mais antigo. */
export async function listar() {
  const todos = await pedido('readonly', (l) => l.getAll());
  return todos.map(({ id, nome, dur, forjado }) => ({ id, nome, dur: dur ?? null, forjado: !!forjado })).reverse();
}

export const apagar = (id) => pedido('readwrite', (l) => l.delete(id));

/** O som guardado com esse id, já decodificado; null se não existe mais. */
export async function ler(id) {
  const s = await pedido('readonly', (l) => l.get(id));
  if (!s) return null;
  return { id: s.id, nome: s.nome, taxa: s.taxa, buffer: await decodificar(s.bytes), root: s.root ?? null, forjado: !!s.forjado };
}
