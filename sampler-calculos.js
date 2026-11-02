// Contas do sampler, sem Web Audio nem navegador: roda no Node (selftest) e na página.

export const CHAVE_INSTRUMENTO = 'mpk.instrumento';
export const MAX_SEGUNDOS = 30;
export const VOZES = 8;
export const FILTROS = ['LP', 'BP', 'HP'];

const lin = (min, max) => ({
  real: (v) => min + (v / 127) * (max - min),
  knob: (x) => ((x - min) / (max - min)) * 127,
});
const exp = (min, max) => ({
  real: (v) => min * (max / min) ** (v / 127),
  knob: (x) => (Math.log(x / min) / Math.log(max / min)) * 127,
});
const ms = (x) => (x < 1 ? `${Math.round(x * 1000)} ms` : `${x.toFixed(2).replace('.', ',')} s`);
const pct = (x) => `${Math.round(x * 100)}%`;
const hz = (x) => (x < 1000 ? `${Math.round(x)} Hz` : `${(x / 1000).toFixed(1).replace('.', ',')} kHz`);

// Cada controle contínuo: faixa real, valor de partida, curva do knob (0..127) e texto na tela.
export const CONTROLES = {
  ataque: { min: 0.001, max: 2, padrao: 0.005, ...exp(0.001, 2), texto: ms },
  decaimento: { min: 0.005, max: 4, padrao: 0.2, ...exp(0.005, 4), texto: ms },
  sustain: { min: 0, max: 1, padrao: 0.8, ...lin(0, 1), texto: (x) => x.toFixed(2).replace('.', ',') },
  release: { min: 0.005, max: 6, padrao: 0.2, ...exp(0.005, 6), texto: ms },
  corte: { min: 40, max: 20000, padrao: 20000, ...exp(40, 20000), texto: hz },
  ressonancia: { min: 0.5, max: 18, padrao: 0.7, ...exp(0.5, 18), texto: (x) => x.toFixed(1).replace('.', ',') },
  drive: { min: 0, max: 1, padrao: 0, ...lin(0, 1), texto: pct },
  delay: { min: 0, max: 1, padrao: 0, ...lin(0, 1), texto: pct },
  reverb: { min: 0, max: 1, padrao: 0, ...lin(0, 1), texto: pct },
  master: { min: 0, max: 1, padrao: 0.85, ...lin(0, 1), texto: pct },
  pitch: { min: -24, max: 24, padrao: 0, ...lin(-24, 24), texto: (x) => `${x > 0 ? '+' : ''}${Math.round(x)} st` },
  mistura: { min: 0, max: 1, padrao: 0, ...lin(0, 1), texto: pct },
};

// O que cada knob da MPK faz com a tela do instrumento aberta.
export const MAPA_K = ['ataque', 'decaimento', 'sustain', 'release', 'corte', 'drive', 'delay', 'reverb'];

export const deKnob = (chave, v) => {
  const c = CONTROLES[chave], x = c.real(Math.min(127, Math.max(0, v)));
  return chave === 'pitch' ? Math.round(x) : x;
};
export const paraKnob = (chave, x) => Math.round(Math.min(127, Math.max(0, CONTROLES[chave].knob(x))));
export const textoDe = (chave, x) => CONTROLES[chave].texto(x);

/** Padrões do instrumento: controles contínuos + chaves + qual som está carregado. */
export function padraoInstrumento() {
  const r = { aberto: true, mod: false, semeado: false, somId: null, oct: 0, root: 60, loop: false, reverso: false, norm: false, filtro: 'LP' };
  for (const [k, c] of Object.entries(CONTROLES)) r[k] = c.padrao;
  return r;
}

/** Devolve um estado sempre válido a partir de qualquer coisa (lixo vira padrão). */
export function validarInstrumento(o) {
  const r = padraoInstrumento();
  if (!o || typeof o !== 'object') return r;
  for (const [k, c] of Object.entries(CONTROLES)) {
    if (typeof o[k] === 'number' && Number.isFinite(o[k]) && o[k] >= c.min && o[k] <= c.max) r[k] = o[k];
  }
  for (const k of ['aberto', 'mod', 'semeado', 'loop', 'reverso', 'norm']) if (typeof o[k] === 'boolean') r[k] = o[k];
  if (Number.isInteger(o.oct) && o.oct >= -3 && o.oct <= 3) r.oct = o.oct;
  if (Number.isInteger(o.root) && o.root >= 0 && o.root <= 127) r.root = o.root;
  if (FILTROS.includes(o.filtro)) r.filtro = o.filtro;
  if (Number.isInteger(o.somId) && o.somId > 0) r.somId = o.somId;
  return r;
}

/** Quanto acelerar o som para esta nota: ROOT toca na altura original; cada 12 semitons dobra. */
export function taxaDaNota(nota, { root = 60, oct = 0, pitch = 0 } = {}) {
  return 2 ** ((nota + 12 * oct + pitch - root) / 12);
}

/** Ganho que leva o maior pico a −1 dBFS; som mudo fica como está. */
export function ganhoNormalizar(canais) {
  let pico = 0;
  for (const c of canais) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > pico) pico = a; }
  return pico > 0 ? 10 ** (-1 / 20) / pico : 1;
}

/** Cópias dos canais com REVERSE e NORM aplicados. Os originais não mudam. */
export function processarCanais(canais, { reverso = false, norm = false } = {}) {
  const g = norm ? ganhoNormalizar(canais) : 1;
  return canais.map((c) => {
    const s = new Float32Array(c.length);
    for (let i = 0; i < c.length; i++) s[i] = c[reverso ? c.length - 1 - i : i] * g;
    return s;
  });
}

/** Corta o silêncio do fim e normaliza em −1 dBFS: é como um timbre renderizado vira som de partida. */
export function aparar(c, taxa) {
  const g = ganhoNormalizar([c]);
  let fim = c.length;
  while (fim > 0 && Math.abs(c[fim - 1]) * g < 10 ** (-60 / 20)) fim--;
  fim = Math.min(c.length, fim + Math.floor(taxa * 0.01));
  const s = new Float32Array(fim);
  for (let i = 0; i < fim; i++) s[i] = c[i] * g;
  return s;
}

/** Mínimo e máximo de cada uma das n fatias: é o que a tela desenha. */
export function picosDaOnda(c, n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * c.length) / n), b = Math.max(a + 1, Math.floor(((i + 1) * c.length) / n));
    let min = 0, max = 0;
    for (let j = a; j < b && j < c.length; j++) { if (c[j] < min) min = c[j]; if (c[j] > max) max = c[j]; }
    r.push([min, max]);
  }
  return r;
}

const TAXAS_MP3 = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

/** Taxa original lida do cabeçalho (o decodificador do navegador a esconde). null se não reconhecer. */
export function lerTaxa(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const txt = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  if (b.length < 12) return null;
  if (txt(0, 4) === 'RIFF' && txt(8, 4) === 'WAVE') {
    for (let i = 12; i + 8 <= b.length;) {
      const t = d.getUint32(i + 4, true);
      if (txt(i, 4) === 'fmt ' && i + 12 <= b.length) return d.getUint32(i + 12, true);
      i += 8 + t + (t & 1);
    }
    return null;
  }
  if (txt(0, 4) === 'fLaC' && b.length >= 21) return (b[18] << 12) | (b[19] << 4) | (b[20] >> 4);
  if (txt(0, 4) === 'OggS') {
    const fim = Math.min(b.length - 16, 128);
    for (let i = 0; i < fim; i++) {
      if (txt(i, 7) === '\x01vorbis') return d.getUint32(i + 12, true);
      if (txt(i, 8) === 'OpusHead') return 48000;
    }
    return null;
  }
  let i = 0;
  if (txt(0, 3) === 'ID3' && b.length >= 10) i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  for (; i + 3 < b.length; i++) {
    if (b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0) {
      const versao = (b[i + 1] >> 3) & 3, indice = (b[i + 2] >> 2) & 3;
      if (versao !== 1 && indice !== 3 && TAXAS_MP3[versao]) return TAXAS_MP3[versao][indice];
    }
  }
  return null;
}

const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** MIDI 60 = C4, como na página do Felipe (48–72 = C3–C5). */
export const nomeNota = (n) => `${NOMES[n % 12]}${Math.floor(n / 12) - 1}`;
