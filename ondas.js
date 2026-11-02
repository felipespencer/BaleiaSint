// Ondas dos osciladores e os cálculos do instrumento que não precisam de Web Audio. Roda no Node e na página.

const H = 64;
// Cada onda é a amplitude do harmônico n (1..H), dada a posição (0..1) e a largura de pulso (0..1).
const formante = (n, centro, largura) => Math.exp(-(((n - centro) / largura) ** 2));
export const ONDAS = [
  { nome: 'SENO SUJO', a: (n, p) => (n === 1 ? 1 : p * 0.5 / n ** 1.4) },
  { nome: 'SERRA', a: (n, p) => (1 / n) * Math.exp((-n * (1 - p)) / 18) },
  { nome: 'PULSO', a: (n, p, w) => Math.abs(Math.sin(Math.PI * n * (0.03 + w * 0.94))) * (2 / n) * Math.exp((-n * (1 - p)) / 24) },
  { nome: 'TRIANGULO', a: (n, p) => (n % 2 ? 1 / n ** 2 : p * 0.3 / n ** 1.5) },
  { nome: 'ORGAO', a: (n, p) => ([1, 2, 3, 4, 6, 8].includes(n) ? 1 / (1 + (n - 1) * (1 - p) * 0.7) : 0) },
  { nome: 'FLAUTA', a: (n, p) => (n === 1 ? 1 : n === 2 ? 0.25 + p * 0.3 : (p * 0.25) / n) },
  { nome: 'VOZ AH', a: (n, p) => (1 / Math.sqrt(n)) * (formante(n, 3 + p * 5, 2) + 0.6 * formante(n, 9 + p * 8, 3) + 0.3 * formante(n, 22 + p * 6, 5)) },
  { nome: 'SINO', a: (n, p) => ([1, 3, 5, 7, 11, 13].includes(n) ? 1 / (1 + n * (1 - p) * 0.25) : 0) },
  { nome: 'CORDA', a: (n, p) => Math.abs(Math.sin(Math.PI * n * (0.08 + p * 0.3))) / n ** 1.1 },
  { nome: 'DIGITAL', a: (n, p) => (Math.sin(n * (1.7 + p * 9)) ** 2) * (1 / n ** 0.6) },
  { nome: 'FM 2:1', a: (n, p) => { const m = p * 5, k = n % 2 ? (n - 1) / 2 : -1; return k < 0 ? 0 : Math.exp(-((k - m * 0.8) ** 2) / (1 + m)) / (1 + k * 0.15); } },
  { nome: 'FITA GASTA', a: (n, p) => (n % 3 === 0 ? 0.25 : 1) / n ** (2 - p) },
];

/** Coeficientes para PeriodicWave: im[n] é o seno do harmônico n. */
export function harmonicos(indice, pos, pw) {
  const o = ONDAS[indice] ?? ONDAS[0], re = new Float32Array(H + 1), im = new Float32Array(H + 1);
  for (let n = 1; n <= H; n++) im[n] = o.a(n, pos, pw);
  return { re, im };
}

/** Um ciclo da onda, de −1 a 1: é o que os terrenos desenham. */
export function cicloDaOnda(indice, pos, pw, pontos = 32) {
  const { im } = harmonicos(indice, pos, pw), s = new Float32Array(pontos);
  let p = 0;
  for (let i = 0; i < pontos; i++) {
    let v = 0;
    for (let n = 1; n <= 24; n++) v += im[n] * Math.sin((2 * Math.PI * n * i) / pontos);
    s[i] = v; if (Math.abs(v) > p) p = Math.abs(v);
  }
  if (p > 0) for (let i = 0; i < pontos; i++) s[i] /= p;
  return s;
}

/** Terreno 3D de uma onda: quadros da posição 0 a 1, em caminhos SVG por faixa. */
export function terreno(indice, pw, posicao = 0.5) {
  const N = 9, M = 26;
  let p1 = '', p2 = '', linha = '', marca = '';
  for (let j = 0; j < N; j++) {
    const k = j / (N - 1), c = cicloDaOnda(indice, k, pw, M + 1);
    const pts = Array.from({ length: M + 1 }, (_, i) => { const t = i / M; return [(34 + t * 108 - j * 3.6).toFixed(1), (36 + j * 6 - t * 18 - c[i] * 12).toFixed(1)]; });
    const d = `M${pts.map((q) => q.join(' ')).join('L')}`, u = pts[M], z = pts[0];
    const corpo = `${d}L${u[0]} ${+u[1] + 26}L${z[0]} ${+z[1] + 26}z`;
    if (j % 2) p1 += corpo; else p2 += corpo;
    if (j === N - 1) linha = d;
    if (j === Math.round(posicao * (N - 1))) marca = d;
  }
  return { p1, p2, linha, marca };
}

/** Estica sem mudar a altura, por sobreposição de janelas que procura o melhor encaixe (WSOLA). */
export function esticar(canais, fator) {
  if (fator === 1) return canais;
  const N = 2048, SAIDA = N / 4, BUSCA = 256, ref = canais[0];
  const n = Math.floor(ref.length * fator);
  const jan = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const saidas = canais.map(() => new Float32Array(n)), soma = new Float32Array(n);
  let ultimo = 0;
  for (let o = 0; o < n; o += SAIDA) {
    const alvo = Math.floor(o / fator);
    let melhor = Math.min(alvo, Math.max(0, ref.length - 1));
    if (o > 0) {
      const natural = ultimo + SAIDA;     // o trecho que naturalmente continuaria o anterior
      let maior = -Infinity;
      for (let d = -BUSCA; d <= BUSCA; d += 8) {
        const c = alvo + d; if (c < 0 || c + N >= ref.length) continue;
        let s = 0;
        for (let i = 0; i < N; i += 16) s += ref[c + i] * (ref[natural + i] || 0);
        if (s > maior) { maior = s; melhor = c; }
      }
    }
    ultimo = melhor;
    for (let i = 0; i < N && o + i < n; i++) {
      for (let k = 0; k < canais.length; k++) saidas[k][o + i] += (canais[k][melhor + i] || 0) * jan[i];
      soma[o + i] += jan[i];
    }
  }
  for (const s of saidas) for (let i = 0; i < n; i++) s[i] /= Math.max(soma[i], 0.05);
  return saidas;
}

/** Oito pontos de corte: os ataques mais fortes; sem ataques claros, fatias iguais. Em amostras, a partir de 0. */
export function fatiar(c, taxa, n = 8) {
  const iguais = Array.from({ length: n }, (_, i) => Math.floor((i * c.length) / n));
  const q = Math.floor(taxa * 0.01), en = [];
  for (let i = 0; i + q < c.length; i += q) { let s = 0; for (let j = 0; j < q; j += 4) s += Math.abs(c[i + j]); en.push(s); }
  const media = en.reduce((a, b) => a + b, 0) / (en.length || 1);
  if (media <= 0) return iguais;
  const picos = [];
  for (let i = 1; i < en.length; i++) { const f = en[i] - en[i - 1]; if (f > media * 0.8) picos.push([f, i * q]); }
  picos.sort((a, b) => b[0] - a[0]);
  const esc = [0], minimo = taxa * 0.05;
  for (const [, p] of picos) { if (esc.length >= n) break; if (esc.every((e) => Math.abs(e - p) > minimo)) esc.push(p); }
  if (esc.length < n) return iguais;
  return esc.sort((a, b) => a - b);
}

/** Ordem das notas do arpejo, sem acorde vazio. */
export function notasDoArp(presas, modo, oitavas, rng = Math.random) {
  const base = [...new Set(presas)].sort((a, b) => a - b), sobe = [];
  for (let o = 0; o < oitavas; o++) for (const n of base) sobe.push(n + 12 * o);
  if (!sobe.length) return [];
  if (modo === 'DESCE') return sobe.reverse();
  if (modo === 'SOBE E DESCE') return sobe.length < 3 ? sobe : [...sobe, ...sobe.slice(1, -1).reverse()];
  if (modo === 'ORDEM') { const o = []; for (let k = 0; k < oitavas; k++) for (const n of presas) o.push(n + 12 * k); return o; }
  if (modo === 'SORTEIO') { const o = [...sobe]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
  return sobe;
}
export const MODOS_ARP = ['SOBE', 'DESCE', 'SOBE E DESCE', 'ORDEM', 'SORTEIO'];
// DIVISOES: passos por tempo
export const DIVISOES = { '1/4': 1, '1/8': 2, '1/8T': 3, '1/16': 4, '1/16T': 6, '1/32': 8 };

export const ACORDES = {
  MAIOR: [0, 4, 7], MENOR: [0, 3, 7], SUS4: [0, 5, 7], DOM7: [0, 4, 7, 10], MAIOR7: [0, 4, 7, 11], MENOR7: [0, 3, 7, 10],
  ADD9: [0, 4, 7, 14], QUINTA: [0, 7, 12], DIMINUTO: [0, 3, 6], JRPG: [0, 7, 14, 16],
};

/** Texturas de fundo: laços de 4 s gerados em código, de ruído moldado. */
export const TEXTURAS = ['VINIL', 'FITA', 'CHUVA', 'VENTO', 'MAR', 'CAVERNA'];
export function gerarTextura(nome, taxa) {
  const n = taxa * 4, s = new Float32Array(n);
  let x = 99991 + TEXTURAS.indexOf(nome) * 77, b = 0, c = 0;
  const r = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 2147483648 - 1; };
  for (let i = 0; i < n; i++) {
    const t = i / n, w = r();
    b += (w - b) * 0.02; c += (w - c) * 0.3;
    const lent = Math.sin(2 * Math.PI * t), dois = Math.sin(4 * Math.PI * t + 1);
    if (nome === 'VINIL') s[i] = w * 0.015 + (r() > 0.9995 ? r() * 0.9 : 0);
    else if (nome === 'FITA') s[i] = (w - c) * 0.1 * (1 + 0.1 * dois);
    else if (nome === 'CHUVA') s[i] = (w - b) * 0.14 + (r() > 0.998 ? r() * 0.3 : 0);
    else if (nome === 'VENTO') s[i] = b * (0.8 + 0.5 * lent + 0.3 * dois);
    else if (nome === 'MAR') s[i] = c * 0.28 * (0.55 + 0.45 * lent) ** 2;
    else s[i] = b * 0.7 + Math.sin(2 * Math.PI * 12 * t) * 0.01;
  }
  const f = Math.floor(taxa * 0.25);   // emenda sem estalo
  for (let i = 0; i < f; i++) { const k = i / f; s[i] = s[i] * k + s[n - f + i] * (1 - k); }
  const fim = n - f, r2 = new Float32Array(fim); r2.set(s.subarray(0, fim));
  let p = 0; for (const v of r2) if (Math.abs(v) > p) p = Math.abs(v);
  if (p > 0) for (let i = 0; i < fim; i++) r2[i] *= 0.7 / p;
  return r2;
}

/** Presets de fábrica: só o que cada um muda; o resto volta ao padrão. */
const osc = (onda, nivel = 0.8, extra = {}) => ({ on: true, onda, nivel, posicao: 0.5, detune: 0, unison: 1, pitch: 0, pw: 0.5, ...extra });
const des = { on: false, onda: 0, nivel: 0.8, posicao: 0.5, detune: 0, unison: 1, pitch: 0, pw: 0.5 };
export const PRESETS_FABRICA = [
  { nome: 'maré mansa', v: { mistura: 0.55, oscs: [osc(5, 0.8), osc(3, 0.4, { pitch: 12 }), des], envS: { a: 0.08, d: 0.4, s: 0.7, r: 0.6 }, reverb: 0.35, delay: 0.15 } },
  { nome: 'caverna azul', v: { mistura: 0.7, oscs: [osc(6, 0.8, { unison: 3, posicao: 0.3 }), osc(7, 0.3, { pitch: 12 }), des], envS: { a: 0.5, d: 0.8, s: 0.8, r: 1.6 }, reverb: 0.7, corte: 3200, textura: { nome: 'CAVERNA', nivel: 0.2 } } },
  { nome: 'templo sob a água', v: { mistura: 0.8, oscs: [osc(6, 0.8, { unison: 5, posicao: 0.65 }), osc(4, 0.3), des], envS: { a: 1.1, d: 1, s: 0.85, r: 2.5 }, reverb: 0.8, delay: 0.2, textura: { nome: 'MAR', nivel: 0.25 } } },
  { nome: 'farol à noite', v: { mistura: 1, oscs: [osc(7, 0.8), osc(0, 0.25, { pitch: -12 }), des], envS: { a: 0.002, d: 1.4, s: 0, r: 1.2 }, delay: 0.35, reverb: 0.4 } },
  { nome: 'pulso de bolso', v: { mistura: 1, oscs: [osc(2, 0.8, { pw: 0.25, posicao: 1 }), des, des], envS: { a: 0.001, d: 0.12, s: 0.6, r: 0.05 }, corte: 9000 } },
  { nome: 'baixo de 16 bits', v: { mistura: 1, poly: false, glide: 0.04, oscs: [osc(1, 0.8, { pitch: -12, posicao: 0.8 }), osc(10, 0.5, { pitch: -12 }), des], fm: 0.2, envS: { a: 0.002, d: 0.25, s: 0.55, r: 0.08 }, corte: 2400, ressonancia: 3 } },
  { nome: 'fanfarra do reino', v: { mistura: 1, oscs: [osc(1, 0.8, { unison: 3, posicao: 0.7 }), osc(2, 0.5, { pw: 0.35 }), des], envS: { a: 0.03, d: 0.3, s: 0.75, r: 0.25 }, reverb: 0.25, chord: { on: true, tipo: 'MAIOR' } } },
  { nome: 'arpejo da fonte', v: { mistura: 1, oscs: [osc(7, 0.8), osc(3, 0.3, { pitch: 12 }), des], envS: { a: 0.002, d: 0.5, s: 0, r: 0.5 }, delay: 0.3, reverb: 0.4, arp: { on: true, modo: 'SOBE E DESCE', div: '1/16', oct: 2 } } },
];
