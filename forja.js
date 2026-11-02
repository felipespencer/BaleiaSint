// A forja do CRAFT: funde dois sons num novo. Sem Web Audio: roda no Node (selftest) e na página.
// O espectro começa no som A e passa para o B com o tempo, com os dois afinados entre si.

const N = 2048, SALTO = 512, MAX_SEGUNDOS = 8, FAIXAS = 16;
const ALVO_PICO = 10 ** (-1 / 20);

/** Gerador pequeno e repetível: a mesma semente dá sempre o mesmo som. */
export function sorteador(semente) {
  let x = (semente >>> 0) || 1;
  return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** FFT no próprio lugar; inv = true faz a inversa, já dividida por n. */
export function fft(re, im, inv = false) {
  const n = re.length;
  for (let i = 0, j = 0; i < n; i++) {
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    let b = n >> 1;
    while (b && j & b) { j ^= b; b >>= 1; }
    j |= b;
  }
  for (let t = 2; t <= n; t <<= 1) {
    const w = ((inv ? 2 : -2) * Math.PI) / t, wr = Math.cos(w), wi = Math.sin(w);
    for (let o = 0; o < n; o += t) {
      let cr = 1, ci = 0;
      for (let k = 0; k < t / 2; k++) {
        const a = o + k, b = a + t / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const c = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = c;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

/** Altura em Hz por autocorrelação; null se o som não tem altura definida (ruído, percussão, silêncio). */
export function estimarAltura(c, taxa) {
  const tam = Math.min(8192, c.length), ini = Math.min(Math.floor(taxa * 0.05), Math.max(0, c.length - tam));
  if (tam < 1024) return null;
  const re = new Float64Array(16384), im = new Float64Array(16384);
  let energia = 0;
  for (let i = 0; i < tam; i++) { const j = (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (tam - 1))) * c[ini + i]; re[i] = j; energia += j * j; }
  if (energia < 1e-7) return null;
  fft(re, im);
  for (let i = 0; i < re.length; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
  fft(re, im, true);
  const lagMin = Math.floor(taxa / 2000), lagMax = Math.min(Math.floor(taxa / 40), tam - 1);
  // compensa o encurtamento da autocorrelação em lags longos
  const r = (l) => re[l] / re[0] / (1 - l / tam);
  let maior = 0;
  // pula o lóbulo em torno de zero: só conta depois de a correlação cair
  let l0 = lagMin; while (l0 < lagMax && r(l0) > 0.2) l0++;
  if (l0 >= lagMax) return null;
  for (let l = l0; l <= lagMax; l++) if (r(l) > maior) maior = r(l);
  if (maior < 0.6) return null;
  // o primeiro pico quase tão alto quanto o maior evita errar uma oitava para baixo
  for (let l = l0 + 1; l < lagMax; l++) {
    const v = r(l);
    if (v >= maior * 0.9 && v >= r(l - 1) && v >= r(l + 1)) {
      const a = r(l - 1), b = v, g = r(l + 1), d = a - 2 * b + g;
      return taxa / (l + (d ? (0.5 * (a - g)) / d : 0));
    }
  }
  return null;
}

export const midiDe = (hz) => Math.round(69 + 12 * Math.log2(hz / 440));
const hzDe = (m) => 440 * 2 ** ((m - 69) / 12);

function reamostrar(c, razao) {
  if (Math.abs(razao - 1) < 1e-4) return c;
  const n = Math.floor(c.length / razao), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = i * razao, j = Math.floor(p), f = p - j; s[i] = (c[j] || 0) * (1 - f) + (c[j + 1] || 0) * f; }
  return s;
}

/** Corta o silêncio do começo, para o ataque dos dois sons coincidir. */
function semSilencio(c) {
  let p = 0; for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > p) p = a; }
  const limiar = p * 0.003;
  let i = 0; while (i < c.length && Math.abs(c[i]) <= limiar) i++;
  return { c: c.subarray(Math.max(0, i - 16)), pico: p };
}

/** Soma os canais em um só. */
export function paraMono(canais) {
  if (canais.length === 1) return canais[0];
  const s = new Float32Array(canais[0].length);
  for (const c of canais) for (let i = 0; i < s.length; i++) s[i] += c[i] / canais.length;
  return s;
}

const INTERVALOS_CAOS = [-12, -7, -5, 0, 5, 7, 12];

/**
 * Funde dois sons mono de mesma taxa. caos = true: B invertido, intervalo sorteado e mistura diferente por faixa.
 * ceder: chamada de tempos em tempos (e aguardada) para a página não travar.
 * Devolve { amostras, root }: root é a nota MIDI em que o som sai na altura original, ou null.
 */
export async function forjar(a0, b0, { taxa, semente = 1, caos = false, mesmo = false, ceder = null } = {}) {
  const rng = sorteador(semente);
  const pa = semSilencio(a0), pb = semSilencio(mesmo || caos ? Float32Array.from(b0).reverse() : b0);
  if (pa.pico < 1e-5 && pb.pico < 1e-5) throw new Error('os dois sons estão mudos');

  const fa = pa.pico > 1e-5 ? estimarAltura(pa.c, taxa) : null, fb = pb.pico > 1e-5 ? estimarAltura(pb.c, taxa) : null;
  // a nota final vem de A; se A não tem altura, de B
  const ref = fa || fb, root = ref ? midiDe(ref) : null;
  const razaoA = fa ? hzDe(root) / fa : 1;
  let razaoB = 1;
  if (fb) {
    let d = 12 * Math.log2(hzDe(root) / fb);
    d -= 12 * Math.round(d / 12);       // o caminho mais curto até a mesma nota, em qualquer oitava
    razaoB = 2 ** (d / 12);
  }
  if (mesmo) razaoB *= 2;
  if (caos) razaoB *= 2 ** (INTERVALOS_CAOS[Math.floor(rng() * INTERVALOS_CAOS.length)] / 12);
  const a = reamostrar(pa.c, razaoA), b = reamostrar(pb.c, razaoB);
  // o nível dos dois é igualado, senão o mais alto apaga o outro
  const ga = pa.pico > 1e-5 ? 1 / pa.pico : 0, gb = pb.pico > 1e-5 ? 1 / pb.pico : 0;

  const tam = Math.min(Math.max(a.length, b.length), Math.floor(MAX_SEGUNDOS * taxa));
  const saida = new Float64Array(tam + N), soma = new Float64Array(tam + N);
  const jan = new Float64Array(N); for (let i = 0; i < N; i++) jan[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);

  // quando e em quanto tempo o som passa de A para B
  const t0 = 0.015 + rng() * 0.07, dur = 0.2 + rng() * 0.9, mMin = 0.05 + rng() * 0.12, mMax = 0.82 + rng() * 0.14;
  const faixaM = caos ? Array.from({ length: FAIXAS }, () => ({ fase: rng() * 6.283, vel: 0.5 + rng() * 4, base: rng() })) : null;

  const ar = new Float64Array(N), ai = new Float64Array(N), br = new Float64Array(N), bi = new Float64Array(N), xr = new Float64Array(N), xi = new Float64Array(N);
  let quadro = 0;
  for (let p = 0; p < tam; p += SALTO, quadro++) {
    for (let i = 0; i < N; i++) {
      ar[i] = (a[p + i] || 0) * ga * jan[i]; ai[i] = 0;
      br[i] = (b[p + i] || 0) * gb * jan[i]; bi[i] = 0;
    }
    fft(ar, ai); fft(br, bi);
    const t = p / taxa, u = Math.min(1, Math.max(0, (t - t0) / dur)), geral = mMin + (mMax - mMin) * u * u * (3 - 2 * u);
    for (let k = 0; k <= N / 2; k++) {
      let m = geral;
      if (faixaM) { const f = faixaM[Math.min(FAIXAS - 1, Math.floor((Math.log2(1 + k) / Math.log2(1 + N / 2)) * FAIXAS))]; m = 0.5 * geral + 0.5 * (0.5 + 0.5 * Math.sin(f.fase + t * f.vel)) * f.base + 0.25 * f.base; m = Math.min(1, m); }
      const ma = Math.hypot(ar[k], ai[k]), mb = Math.hypot(br[k], bi[k]);
      const pesoA = (1 - m) * ma, pesoB = m * mb, mag = pesoA + pesoB;
      // a fase é a de quem pesa mais; somar as duas faria os sons se cancelarem
      if (pesoA >= pesoB) { const g = ma > 1e-12 ? mag / ma : 0; xr[k] = ar[k] * g; xi[k] = ai[k] * g; } else { const g = mb > 1e-12 ? mag / mb : 0; xr[k] = br[k] * g; xi[k] = bi[k] * g; }
      if (k > 0 && k < N / 2) { xr[N - k] = xr[k]; xi[N - k] = -xi[k]; }
    }
    xi[0] = 0; xi[N / 2] = 0;
    fft(xr, xi, true);
    for (let i = 0; i < N; i++) { saida[p + i] += xr[i] * jan[i]; soma[p + i] += jan[i] * jan[i]; }
    if (ceder && quadro % 48 === 47) await ceder();
  }

  const r = new Float32Array(tam);
  let pico = 0;
  for (let i = 0; i < tam; i++) { const v = saida[i] / Math.max(soma[i], 0.02); r[i] = v; const q = Math.abs(v); if (q > pico) pico = q; }
  if (pico < 1e-9) throw new Error('a fusão saiu muda');
  const fim = Math.min(tam, Math.floor(taxa * 0.01));
  for (let i = 0; i < tam; i++) r[i] *= ALVO_PICO / pico;
  for (let i = 0; i < fim; i++) r[tam - 1 - i] *= i / fim;   // sem estalo no final
  return { amostras: r, root };
}

/** Escolhe quem funde: com MOD, o carregado e outro; sem MOD, dois sorteados. null se não há som. */
export function escolherPar(ids, carregado, mod, rng) {
  if (!ids.length) return null;
  if (ids.length === 1) return [ids[0], ids[0]];
  const outro = (fora) => { const l = ids.filter((i) => i !== fora); return l[Math.floor(rng() * l.length)]; };
  if (mod && carregado !== null && ids.includes(carregado)) return [carregado, outro(carregado)];
  const a = ids[Math.floor(rng() * ids.length)];
  return [a, outro(a)];
}

const curto = (n) => { const s = n.replace(/\.[a-z0-9]{2,5}$/i, ''); return s.length > 18 ? s.slice(0, 17) + '…' : s; };
export const nomeForjado = (a, b) => `${curto(a)} + ${curto(b)}`;

/** WAV de 16 bits mono: como o som forjado fica guardado na biblioteca. */
export function paraWav(c, taxa) {
  const b = new ArrayBuffer(44 + c.length * 2), d = new DataView(b);
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, 'RIFF'); d.setUint32(4, 36 + c.length * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, taxa, true);
  d.setUint32(28, taxa * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); txt(36, 'data'); d.setUint32(40, c.length * 2, true);
  for (let i = 0; i < c.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, c[i])) * 32767, true);
  return b;
}
