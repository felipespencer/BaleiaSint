// Receitas dos timbres clássicos. Puro: roda em Node (validação) e no navegador (síntese).
// Cada receita é declarativa; quem toca é sintetizador.js.

export const PARAMETROS = ['corte', 'ressonancia', 'ataque', 'decaimento', 'sustain', 'release', 'modulacao', 'volume'];
export const ROTULOS = { corte: 'CUTOFF', ressonancia: 'RESSON', ataque: 'ATAQUE', decaimento: 'DECAIM', sustain: 'SUSTAIN', release: 'RELEASE', modulacao: 'MOD', volume: 'VOLUME' };

// 0..1 ↔ valor real
const log = (min, max) => ({ real: (x) => min * (max / min) ** x, norm: (v) => Math.log(v / min) / Math.log(max / min) });
const lin = (min, max) => ({ real: (x) => min + (max - min) * x, norm: (v) => (v - min) / (max - min) });
export const ESCALAS = {
  corte: log(100, 12000), ressonancia: lin(0.5, 18), ataque: log(0.001, 2), decaimento: log(0.01, 3),
  sustain: lin(0, 1), release: log(0.01, 4), modulacao: lin(0, 1), volume: lin(0, 1),
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const paraReal = (chave, x) => ESCALAS[chave].real(clamp01(x));
export const deReal = (chave, v) => clamp01(ESCALAS[chave].norm(v));

// Bancos da faixa de timbres: 8 casas cada, índice global = de + casa. PROG CHANGE n escolhe o índice global n.
export const BANCOS = [{ nome: 'Clássicos', de: 0 }, { nome: 'Brasil e América Latina', de: 8 }, { nome: 'Games anos 90', de: 14 }, { nome: 'Samba', de: 22 }];

export const TIMBRES = [
  {
    nome: 'Baixo Moog', descricao: 'dois dentes de serra detonados e sub quadrada, filtro de 4 polos ressonante',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -6, nivel: 0.45 },
      { tipo: 'sawtooth', oitava: 0, detune: 6, nivel: 0.45 },
      { tipo: 'square', oitava: -1, detune: 0, nivel: 0.35 },
    ],
    filtro: { tipo: 'lowpass', corte: 300, ressonancia: 8, polos: 4, envQuantidade: 2500, acompanhaTeclado: 0.3 },
    envFiltro: { a: 0.005, d: 0.3, s: 0.15, r: 0.2 },
    envAmp: { a: 0.004, d: 0.25, s: 0.8, r: 0.15 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0, saturacao: 0.25,
    velocidade: { amp: 0.8, filtro: 0.6 },
    mono: true, glide: 0.05,
    ganho: 0.7,
  },
  {
    nome: 'Pad Juno', descricao: 'dente de serra com sub, chorus largo, ataque e release longos',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -4, nivel: 0.5 },
      { tipo: 'sawtooth', oitava: 0, detune: 4, nivel: 0.5 },
      { tipo: 'square', oitava: -1, detune: 0, nivel: 0.25 },
    ],
    filtro: { tipo: 'lowpass', corte: 1200, ressonancia: 1, polos: 2, envQuantidade: 800, acompanhaTeclado: 0.5 },
    envFiltro: { a: 0.6, d: 1.0, s: 0.6, r: 1.5 },
    envAmp: { a: 0.5, d: 1.0, s: 0.8, r: 1.5 },
    lfo: { freq: 5.5, vibrato: 3 },
    chorus: 0.7, saturacao: 0,
    velocidade: { amp: 0.5, filtro: 0.4 },
    ganho: 0.45,
  },
  {
    nome: 'Piano elétrico', descricao: 'FM de dois operadores com tine, tremolo lento',
    fm: {
      portadoras: [{ razao: 1, detune: 0, nivel: 1 }, { razao: 1, detune: 5, nivel: 0.3 }],
      moduladores: [
        { razao: 1, indice: 2.5, decaimento: 0.5, sustain: 0.15 },
        { razao: 14, indice: 0.35, decaimento: 0.08, sustain: 0 },
      ],
    },
    filtro: { tipo: 'lowpass', corte: 6000, ressonancia: 0.7, polos: 2, envQuantidade: 0, acompanhaTeclado: 0 },
    envFiltro: { a: 0.003, d: 0.5, s: 1, r: 0.4 },
    envAmp: { a: 0.003, d: 1.5, s: 0.2, r: 0.4 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0.15, saturacao: 0.1,
    tremolo: { freq: 4.5, profundidade: 0.25 },
    velocidade: { amp: 0.9, filtro: 0.8 },
    ganho: 0.6,
  },
  {
    nome: 'Órgão', descricao: 'drawbars aditivos com clique de percussão e tremolo',
    aditivo: { harmonicos: [0, 1, 0.9, 0.7, 0.5, 0, 0.35, 0, 0.25] },
    percussao: { harmonico: 3, nivel: 0.5, decaimento: 0.25 },
    filtro: { tipo: 'lowpass', corte: 8000, ressonancia: 0.7, polos: 2, envQuantidade: 0, acompanhaTeclado: 0 },
    envFiltro: { a: 0.004, d: 0.01, s: 1, r: 0.05 },
    envAmp: { a: 0.004, d: 0.01, s: 1, r: 0.05 },
    lfo: { freq: 6, vibrato: 0 },
    chorus: 0.2, saturacao: 0.15,
    tremolo: { freq: 6.2, profundidade: 0.3 },
    velocidade: { amp: 0.2, filtro: 0 },
    ganho: 0.5,
  },
  {
    nome: 'Lead 303', descricao: 'dente de serra mono com filtro ressonante e glide, acid',
    osciladores: [{ tipo: 'sawtooth', oitava: 0, detune: 0, nivel: 0.9 }],
    filtro: { tipo: 'lowpass', corte: 400, ressonancia: 12, polos: 4, envQuantidade: 3000, acompanhaTeclado: 0.2 },
    envFiltro: { a: 0.003, d: 0.25, s: 0.05, r: 0.1 },
    envAmp: { a: 0.003, d: 0.2, s: 0.9, r: 0.08 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0, saturacao: 0.4,
    velocidade: { amp: 0.7, filtro: 0.9 },
    mono: true, glide: 0.08,
    ganho: 0.6,
  },
  {
    nome: 'Strings', descricao: 'três dentes de serra detonados, chorus largo, ataque lento',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -3, nivel: 0.4 },
      { tipo: 'sawtooth', oitava: 0, detune: 3, nivel: 0.4 },
      { tipo: 'sawtooth', oitava: -1, detune: 0, nivel: 0.2 },
    ],
    filtro: { tipo: 'lowpass', corte: 2500, ressonancia: 0.8, polos: 2, envQuantidade: 500, acompanhaTeclado: 0.3 },
    envFiltro: { a: 0.3, d: 0.5, s: 0.8, r: 0.8 },
    envAmp: { a: 0.35, d: 0.5, s: 0.9, r: 0.9 },
    lfo: { freq: 5.2, vibrato: 4 },
    chorus: 0.8, saturacao: 0,
    velocidade: { amp: 0.5, filtro: 0.3 },
    ganho: 0.4,
  },
  {
    nome: 'Brass', descricao: 'dois dentes de serra, filtro abrindo no ataque, leve saturação',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -2, nivel: 0.5 },
      { tipo: 'sawtooth', oitava: 0, detune: 2, nivel: 0.5 },
    ],
    filtro: { tipo: 'lowpass', corte: 500, ressonancia: 2, polos: 4, envQuantidade: 3500, acompanhaTeclado: 0.5 },
    envFiltro: { a: 0.09, d: 0.3, s: 0.6, r: 0.2 },
    envAmp: { a: 0.06, d: 0.2, s: 0.85, r: 0.2 },
    lfo: { freq: 5.5, vibrato: 5 },
    chorus: 0, saturacao: 0.3,
    velocidade: { amp: 0.8, filtro: 0.8 },
    ganho: 0.55,
  },
  {
    nome: 'Pluck', descricao: 'triângulo com serra e seno uma oitava acima, filtro e amplitude decaindo rápido',
    osciladores: [
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.6 },
      { tipo: 'sawtooth', oitava: 0, detune: 0, nivel: 0.3 },
      { tipo: 'sine', oitava: 1, detune: 0, nivel: 0.2 },
    ],
    filtro: { tipo: 'lowpass', corte: 800, ressonancia: 3, polos: 2, envQuantidade: 5000, acompanhaTeclado: 0.7 },
    envFiltro: { a: 0.001, d: 0.12, s: 0, r: 0.1 },
    envAmp: { a: 0.001, d: 0.5, s: 0, r: 0.3 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0.2, saturacao: 0,
    velocidade: { amp: 0.9, filtro: 0.9 },
    ganho: 0.9,
  },

  // ---- banco 2: Brasil e América Latina (índices 8..15) ----
  {
    nome: 'Sanfona', descricao: 'sanfona de forró: três palhetas desafinadas (musette), sub, fole de ruído, ataque de fole',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -14, nivel: 0.3 },
      { tipo: 'sawtooth', oitava: 0, detune: 0, nivel: 0.3 },
      { tipo: 'sawtooth', oitava: 0, detune: 14, nivel: 0.3 },
      { tipo: 'square', oitava: -1, detune: 0, nivel: 0.12 },
    ],
    ruido: { filtro: 'lowpass', freq: 1200, q: 0.7, acompanhaTeclado: 0, nivel: 0.02, env: { a: 0.03, d: 0.1, s: 1, r: 0.05 } },
    filtro: { tipo: 'lowpass', corte: 3000, ressonancia: 1, polos: 2, envQuantidade: 300, acompanhaTeclado: 0.3 },
    envFiltro: { a: 0.02, d: 0.1, s: 1, r: 0.07 },
    envAmp: { a: 0.025, d: 0.1, s: 1, r: 0.07 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0, saturacao: 0.12,
    velocidade: { amp: 0.4, filtro: 0.2 },
    ganho: 0.5,
  },
  {
    nome: 'Pífano', descricao: 'pífano de bambu das bandas cabaçais: agudo, soproso, scoop no ataque, vibrato rápido',
    osciladores: [
      { tipo: 'sine', oitava: 1, detune: 0, nivel: 0.55 },
      { tipo: 'triangle', oitava: 1, detune: 0, nivel: 0.3 },
      { tipo: 'sawtooth', oitava: 1, detune: 0, nivel: 0.12 },
      { tipo: 'sine', oitava: 2, detune: 0, nivel: 0.1 },
    ],
    ruido: { filtro: 'bandpass', freq: 1046, q: 2, acompanhaTeclado: 1, nivel: 0.2, env: { a: 0.01, d: 0.2, s: 0.3, r: 0.08 } },
    envTom: { inicio: -35, tempo: 0.07 },
    filtro: { tipo: 'lowpass', corte: 4500, ressonancia: 0.8, polos: 2, envQuantidade: 500, acompanhaTeclado: 0 },
    envFiltro: { a: 0.03, d: 0.2, s: 1, r: 0.15 },
    envAmp: { a: 0.03, d: 0.2, s: 0.85, r: 0.15 },
    lfo: { freq: 6, vibrato: 8 },
    chorus: 0, saturacao: 0,
    velocidade: { amp: 0.7, filtro: 0.5 },
    mono: true, glide: 0.015,
    ganho: 0.85,
  },
  {
    nome: 'Acordeón vallenato', descricao: 'acordeão de botões do vallenato: palhetas mais retas e brilhantes que a sanfona, ataque seco',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -6, nivel: 0.3 },
      { tipo: 'sawtooth', oitava: 0, detune: 6, nivel: 0.3 },
      { tipo: 'square', oitava: 1, detune: 0, nivel: 0.1 },
      { tipo: 'square', oitava: 0, detune: 0, nivel: 0.12 },
    ],
    ruido: { filtro: 'lowpass', freq: 1800, q: 0.7, acompanhaTeclado: 0, nivel: 0.02, env: { a: 0.015, d: 0.08, s: 1, r: 0.04 } },
    filtro: { tipo: 'lowpass', corte: 4200, ressonancia: 1.2, polos: 2, envQuantidade: 500, acompanhaTeclado: 0.3 },
    envFiltro: { a: 0.01, d: 0.08, s: 1, r: 0.05 },
    envAmp: { a: 0.012, d: 0.08, s: 1, r: 0.05 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0, saturacao: 0.2,
    velocidade: { amp: 0.5, filtro: 0.3 },
    ganho: 0.5,
  },
  {
    nome: 'Gaita colombiana', descricao: 'gaita de cana da cumbia: flauta grave e nasal, muito sopro, vibrato lento',
    osciladores: [
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.6 },
      { tipo: 'sine', oitava: 1, detune: 0, nivel: 0.25 },
      { tipo: 'sawtooth', oitava: 0, detune: 0, nivel: 0.1 },
    ],
    ruido: { filtro: 'bandpass', freq: 800, q: 1.5, acompanhaTeclado: 1, nivel: 0.3, env: { a: 0.02, d: 0.25, s: 0.45, r: 0.1 } },
    envTom: { inicio: -50, tempo: 0.09 },
    filtro: { tipo: 'lowpass', corte: 2600, ressonancia: 1.5, polos: 2, envQuantidade: 400, acompanhaTeclado: 0.4 },
    envFiltro: { a: 0.04, d: 0.25, s: 1, r: 0.15 },
    envAmp: { a: 0.04, d: 0.2, s: 0.85, r: 0.15 },
    lfo: { freq: 4.5, vibrato: 12 },
    chorus: 0, saturacao: 0.05,
    velocidade: { amp: 0.7, filtro: 0.5 },
    mono: true, glide: 0.03,
    ganho: 0.85,
  },
  {
    nome: 'Guitarra chicha', descricao: 'guitarra da cumbia peruana: palheta curta, chorus aguado e vibrato de alavanca',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: 0, nivel: 0.5 },
      { tipo: 'square', oitava: 0, detune: 7, nivel: 0.22 },
    ],
    filtro: { tipo: 'lowpass', corte: 1500, ressonancia: 4, polos: 2, envQuantidade: 2600, acompanhaTeclado: 0.5 },
    envFiltro: { a: 0.002, d: 0.22, s: 0.2, r: 0.12 },
    envAmp: { a: 0.002, d: 0.5, s: 0.25, r: 0.18 },
    lfo: { freq: 5.5, vibrato: 16 },
    chorus: 0.8, saturacao: 0.35,
    velocidade: { amp: 0.8, filtro: 0.7 },
    ganho: 0.6,
  },
  {
    nome: 'Órgão sonidero', descricao: 'órgão transistorizado dos sonideros: quadrado fino, vibrato constante e chorus',
    osciladores: [
      { tipo: 'square', oitava: 0, detune: 0, nivel: 0.32 },
      { tipo: 'square', oitava: 1, detune: 3, nivel: 0.16 },
      { tipo: 'sawtooth', oitava: 2, detune: 0, nivel: 0.06 },
    ],
    filtro: { tipo: 'lowpass', corte: 3600, ressonancia: 1, polos: 2, envQuantidade: 0, acompanhaTeclado: 0.2 },
    envFiltro: { a: 0.001, d: 0.1, s: 1, r: 0.05 },
    envAmp: { a: 0.004, d: 0.05, s: 1, r: 0.05 },
    lfo: { freq: 6.2, vibrato: 14 },
    chorus: 0.6, saturacao: 0.12,
    velocidade: { amp: 0.2, filtro: 0 },
    ganho: 0.6,
  },
  {
    nome: 'Ocarina', descricao: 'ocarina de jogo de aventura: quase seno puro, sopro leve, entrada com scoop e eco',
    osciladores: [
      { tipo: 'sine', oitava: 0, detune: 0, nivel: 0.8 },
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.12 },
      { tipo: 'sine', oitava: 1, detune: 0, nivel: 0.05 },
    ],
    ruido: { filtro: 'bandpass', freq: 1500, q: 1.5, acompanhaTeclado: 1, nivel: 0.07, env: { a: 0.02, d: 0.2, s: 0.5, r: 0.08 } },
    envTom: { inicio: -35, tempo: 0.07 },
    filtro: { tipo: 'lowpass', corte: 3500, ressonancia: 0.7, polos: 2, envQuantidade: 0, acompanhaTeclado: 0.5 },
    envFiltro: { a: 0.01, d: 0.1, s: 1, r: 0.1 },
    envAmp: { a: 0.035, d: 0.2, s: 0.9, r: 0.12 },
    lfo: { freq: 5, vibrato: 7 },
    chorus: 0, saturacao: 0,
    eco: { tempo: 0.27, realimentacao: 0.35, nivel: 0.3 },
    velocidade: { amp: 0.5, filtro: 0 },
    mono: true, glide: 0.02,
    ganho: 0.9,
  },
  {
    nome: 'Harpa de fada', descricao: 'harpa de 16 bits: corda beliscada abafada, queda longa e eco largo',
    aditivo: { harmonicos: [0, 1, 0.55, 0.3, 0.16, 0.1, 0.05, 0.03] },
    filtro: { tipo: 'lowpass', corte: 1300, ressonancia: 0.7, polos: 2, envQuantidade: 3000, acompanhaTeclado: 0.6 },
    envFiltro: { a: 0.001, d: 0.25, s: 0.1, r: 0.3 },
    envAmp: { a: 0.002, d: 1.6, s: 0, r: 0.7 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0.15, saturacao: 0,
    eco: { tempo: 0.3, realimentacao: 0.42, nivel: 0.38 },
    velocidade: { amp: 0.7, filtro: 0.6 },
    ganho: 1, reforco: 1.7,
  },
  {
    nome: 'Flauta SNES', descricao: 'flauta de cartucho: sample curto e abafado, vibrato de loop e eco',
    osciladores: [
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.65 },
      { tipo: 'sine', oitava: 1, detune: 0, nivel: 0.18 },
    ],
    ruido: { filtro: 'bandpass', freq: 2000, q: 1.2, acompanhaTeclado: 1, nivel: 0.1, env: { a: 0.03, d: 0.15, s: 0.35, r: 0.08 } },
    filtro: { tipo: 'lowpass', corte: 2300, ressonancia: 0.8, polos: 2, envQuantidade: 300, acompanhaTeclado: 0.4 },
    envFiltro: { a: 0.04, d: 0.2, s: 0.7, r: 0.1 },
    envAmp: { a: 0.05, d: 0.2, s: 0.85, r: 0.15 },
    lfo: { freq: 5.3, vibrato: 12 },
    chorus: 0, saturacao: 0,
    eco: { tempo: 0.24, realimentacao: 0.35, nivel: 0.3 },
    velocidade: { amp: 0.5, filtro: 0.3 },
    ganho: 1,
  },
  {
    nome: 'Cordas SNES', descricao: 'cordas de RPG: serras detonadas e bem abafadas, entrada lenta e eco',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -8, nivel: 0.42 },
      { tipo: 'sawtooth', oitava: 0, detune: 8, nivel: 0.42 },
    ],
    filtro: { tipo: 'lowpass', corte: 1500, ressonancia: 0.7, polos: 4, envQuantidade: 300, acompanhaTeclado: 0.4 },
    envFiltro: { a: 0.3, d: 0.5, s: 0.8, r: 0.4 },
    envAmp: { a: 0.28, d: 0.4, s: 0.9, r: 0.5 },
    lfo: { freq: 4.8, vibrato: 5 },
    chorus: 0.45, saturacao: 0,
    eco: { tempo: 0.28, realimentacao: 0.35, nivel: 0.22 },
    velocidade: { amp: 0.3, filtro: 0.2 },
    ganho: 0.75,
  },
  {
    nome: 'Fanfarra', descricao: 'metais de abertura de jogo: serras com ataque que abre o filtro e entrada por baixo',
    osciladores: [
      { tipo: 'sawtooth', oitava: 0, detune: -4, nivel: 0.42 },
      { tipo: 'sawtooth', oitava: 0, detune: 4, nivel: 0.42 },
      { tipo: 'square', oitava: 0, detune: 0, nivel: 0.1 },
    ],
    envTom: { inicio: -30, tempo: 0.05 },
    filtro: { tipo: 'lowpass', corte: 1000, ressonancia: 1, polos: 2, envQuantidade: 2200, acompanhaTeclado: 0.4 },
    envFiltro: { a: 0.03, d: 0.25, s: 0.45, r: 0.15 },
    envAmp: { a: 0.02, d: 0.25, s: 0.85, r: 0.15 },
    lfo: { freq: 5.2, vibrato: 4 },
    chorus: 0.2, saturacao: 0.12,
    eco: { tempo: 0.25, realimentacao: 0.3, nivel: 0.2 },
    velocidade: { amp: 0.6, filtro: 0.7 },
    ganho: 0.7,
  },
  {
    nome: 'Coral de templo', descricao: 'coro sintético de RPG: harmônicos em torno da vogal aah, entrada lenta, chorus e eco',
    aditivo: { harmonicos: [0, 0.5, 0.75, 1, 0.8, 0.45, 0.25, 0.3, 0.2, 0.1, 0.05] },
    filtro: { tipo: 'lowpass', corte: 2400, ressonancia: 0.7, polos: 2, envQuantidade: 0, acompanhaTeclado: 0.2 },
    envFiltro: { a: 0.1, d: 0.2, s: 1, r: 0.4 },
    envAmp: { a: 0.35, d: 0.4, s: 0.9, r: 0.6 },
    lfo: { freq: 4.6, vibrato: 7 },
    chorus: 0.8, saturacao: 0,
    eco: { tempo: 0.32, realimentacao: 0.4, nivel: 0.3 },
    velocidade: { amp: 0.3, filtro: 0 },
    ganho: 0.85,
  },
  {
    nome: 'Pulso Game Boy', descricao: 'canal de pulso de portátil: onda quadrada crua, queda curta e nada de eco',
    osciladores: [{ tipo: 'square', oitava: 0, detune: 0, nivel: 0.5 }],
    filtro: { tipo: 'lowpass', corte: 9000, ressonancia: 0.5, polos: 2, envQuantidade: 0, acompanhaTeclado: 0 },
    envFiltro: { a: 0.001, d: 0.1, s: 1, r: 0.03 },
    envAmp: { a: 0.001, d: 0.3, s: 0.55, r: 0.04 },
    lfo: { freq: 6, vibrato: 0 },
    chorus: 0, saturacao: 0,
    velocidade: { amp: 0.25, filtro: 0 },
    ganho: 1, reforco: 1.7,
  },
  {
    nome: 'Baixo Mega Drive', descricao: 'baixo FM de 16 bits: dois operadores, estalo metálico no ataque',
    fm: {
      portadoras: [{ razao: 1, detune: 0, nivel: 1 }],
      moduladores: [
        { razao: 1, indice: 3.2, decaimento: 0.3, sustain: 0.18 },
        { razao: 3, indice: 0.8, decaimento: 0.06, sustain: 0 },
      ],
    },
    filtro: { tipo: 'lowpass', corte: 5000, ressonancia: 0.7, polos: 2, envQuantidade: 0, acompanhaTeclado: 0 },
    envFiltro: { a: 0.001, d: 0.1, s: 1, r: 0.05 },
    envAmp: { a: 0.002, d: 0.6, s: 0.5, r: 0.07 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0, saturacao: 0.15,
    velocidade: { amp: 0.6, filtro: 0 },
    mono: true, glide: 0,
    ganho: 0.75,
  },
  {
    nome: 'Cavaquinho', descricao: 'quatro cordas de aço curtas: ataque de palheta, muito brilho e queda rápida',
    osciladores: [
      { tipo: 'sawtooth', oitava: 1, detune: -3, nivel: 0.4 },
      { tipo: 'square', oitava: 1, detune: 4, nivel: 0.16 },
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.28 },
    ],
    ruido: { filtro: 'highpass', freq: 3500, q: 0.7, acompanhaTeclado: 0, nivel: 0.05, env: { a: 0.001, d: 0.02, s: 0, r: 0.02 } },
    filtro: { tipo: 'lowpass', corte: 1800, ressonancia: 2, polos: 2, envQuantidade: 5500, acompanhaTeclado: 0.6 },
    envFiltro: { a: 0.001, d: 0.09, s: 0.1, r: 0.08 },
    envAmp: { a: 0.001, d: 0.42, s: 0, r: 0.12 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0.1, saturacao: 0.05,
    velocidade: { amp: 0.85, filtro: 0.8 },
    ganho: 1, reforco: 1.2,
  },
  {
    nome: 'Violão de 7', descricao: 'violão de sete cordas de nylon: corpo grave e redondo, baixarias com a corda de dó',
    osciladores: [
      { tipo: 'triangle', oitava: 0, detune: 0, nivel: 0.6 },
      { tipo: 'sawtooth', oitava: 0, detune: 2, nivel: 0.14 },
      { tipo: 'sine', oitava: -1, detune: 0, nivel: 0.22 },
    ],
    ruido: { filtro: 'bandpass', freq: 2500, q: 1, acompanhaTeclado: 0, nivel: 0.025, env: { a: 0.001, d: 0.015, s: 0, r: 0.02 } },
    filtro: { tipo: 'lowpass', corte: 1100, ressonancia: 1, polos: 2, envQuantidade: 2200, acompanhaTeclado: 0.5 },
    envFiltro: { a: 0.001, d: 0.14, s: 0.15, r: 0.15 },
    envAmp: { a: 0.002, d: 1.1, s: 0, r: 0.25 },
    lfo: { freq: 5, vibrato: 0 },
    chorus: 0.08, saturacao: 0,
    velocidade: { amp: 0.8, filtro: 0.6 },
    ganho: 1, reforco: 1.45,
  },
];

/** Parâmetros 0..1 iniciais de um timbre, derivados da receita (o que os knobs mostram antes de serem girados). */
export function parametrosIniciais(t) {
  return {
    corte: deReal('corte', t.filtro.corte), ressonancia: deReal('ressonancia', t.filtro.ressonancia),
    ataque: deReal('ataque', t.envAmp.a), decaimento: deReal('decaimento', t.envAmp.d),
    sustain: t.envAmp.s, release: deReal('release', t.envAmp.r),
    modulacao: 0.5, volume: t.ganho,
  };
}

/** Lista de erros da receita (vazia se válida). */
export function validar(t) {
  const erros = [];
  const num = (v, a, b, nome) => { if (typeof v !== 'number' || Number.isNaN(v) || v < a || v > b) erros.push(`${nome} fora de ${a}..${b}: ${v}`); };
  if (!t || typeof t.nome !== 'string' || !t.nome) erros.push('sem nome');
  const fontes = ['osciladores', 'aditivo', 'fm'].filter((k) => t[k]);
  if (fontes.length === 0) erros.push(`${t?.nome}: sem fonte (osciladores, aditivo ou fm)`);
  for (const o of t.osciladores || []) {
    if (!['sine', 'triangle', 'sawtooth', 'square'].includes(o.tipo)) erros.push(`${t.nome}: tipo de oscilador ${o.tipo}`);
    num(o.nivel, 0, 1, `${t.nome}: nivel`); num(o.detune ?? 0, -1200, 1200, `${t.nome}: detune`); num(o.oitava ?? 0, -3, 3, `${t.nome}: oitava`);
  }
  if (t.aditivo) { if (!Array.isArray(t.aditivo.harmonicos) || t.aditivo.harmonicos.length < 2) erros.push(`${t.nome}: aditivo.harmonicos`); }
  if (t.fm) {
    if (!t.fm.portadoras?.length || !t.fm.moduladores?.length) erros.push(`${t.nome}: fm precisa de portadoras e moduladores`);
    for (const m of t.fm.moduladores || []) { num(m.razao, 0.01, 32, `${t.nome}: razao`); num(m.indice, 0, 20, `${t.nome}: indice`); num(m.decaimento, 0.001, 10, `${t.nome}: decaimento fm`); }
  }
  if (!t.filtro) erros.push(`${t.nome}: sem filtro`);
  else { num(t.filtro.corte, 20, 20000, `${t.nome}: corte`); num(t.filtro.ressonancia, 0, 30, `${t.nome}: ressonancia`); if (![2, 4].includes(t.filtro.polos)) erros.push(`${t.nome}: polos`); }
  for (const e of ['envFiltro', 'envAmp']) {
    const env = t[e]; if (!env) { erros.push(`${t.nome}: sem ${e}`); continue; }
    num(env.a, 0, 10, `${t.nome}: ${e}.a`); num(env.d, 0, 10, `${t.nome}: ${e}.d`); num(env.s, 0, 1, `${t.nome}: ${e}.s`); num(env.r, 0, 10, `${t.nome}: ${e}.r`);
  }
  num(t.chorus ?? 0, 0, 1, `${t.nome}: chorus`); num(t.saturacao ?? 0, 0, 1, `${t.nome}: saturacao`); num(t.ganho, 0, 1, `${t.nome}: ganho`); num(t.reforco ?? 1, 1, 3, `${t.nome}: reforco`);
  if (t.tremolo) { num(t.tremolo.freq, 0.1, 20, `${t.nome}: tremolo.freq`); num(t.tremolo.profundidade, 0, 1, `${t.nome}: tremolo.profundidade`); }
  if (t.ruido) {
    const r = t.ruido;
    if (!['lowpass', 'bandpass', 'highpass'].includes(r.filtro)) erros.push(`${t.nome}: ruido.filtro ${r.filtro}`);
    num(r.freq, 20, 20000, `${t.nome}: ruido.freq`); num(r.q ?? 1, 0.1, 30, `${t.nome}: ruido.q`);
    num(r.acompanhaTeclado ?? 0, 0, 1, `${t.nome}: ruido.acompanhaTeclado`); num(r.nivel, 0, 1, `${t.nome}: ruido.nivel`);
    if (!r.env) erros.push(`${t.nome}: ruido sem env`);
    else { num(r.env.a, 0, 10, `${t.nome}: ruido.env.a`); num(r.env.d, 0, 10, `${t.nome}: ruido.env.d`); num(r.env.s, 0, 1, `${t.nome}: ruido.env.s`); num(r.env.r ?? 0, 0, 10, `${t.nome}: ruido.env.r`); }
  }
  if (t.eco) { num(t.eco.tempo, 0.02, 1, `${t.nome}: eco.tempo`); num(t.eco.realimentacao, 0, 0.9, `${t.nome}: eco.realimentacao`); num(t.eco.nivel, 0, 1, `${t.nome}: eco.nivel`); }
  if (t.envTom) { num(t.envTom.inicio, -2400, 2400, `${t.nome}: envTom.inicio`); num(t.envTom.tempo, 0.005, 5, `${t.nome}: envTom.tempo`); }
  return erros;
}
