// Sampler: um som importado tocado nas teclas, com 8 vozes, envelope e um barramento de filtro, drive, delay e reverb.
// Funciona em AudioContext e em OfflineAudioContext; `quando` permite agendar notas para as medições.
import { VOZES, padraoInstrumento, processarCanais, taxaDaNota } from './sampler-calculos.js';

const LFO_HZ = 5.5, VIBRATO_CENTS = 70, TREMOLO = 0.3, FILTRO_ABRE_OITAVAS = 2;
const DELAY_S = 0.32, DELAY_VOLTA = 0.38, DELAY_ESCURO = 2600, REVERB_S = 2.4;

function respostaReverb(ctx) {
  const n = Math.floor(REVERB_S * ctx.sampleRate), canais = Math.min(2, ctx.destination.channelCount);
  const b = ctx.createBuffer(canais, n, ctx.sampleRate);
  let x = 12345;   // ruído com semente fixa: a mesma resposta em toda medição
  for (let c = 0; c < canais; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) {
      x = (x * 1664525 + 1013904223) >>> 0;
      d[i] = ((x / 2147483648) - 1) * Math.exp((-6.9 * i) / n);
    }
  }
  return b;
}

function curvaDrive(q) {
  if (q <= 0) return null;
  const k = 1 + q * 14, n = 2049, c = new Float32Array(n), t = Math.tanh(k);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(k * ((i / (n - 1)) * 2 - 1)) / t;
  return c;
}

export function criarSampler(ctx, destino) {
  const p = padraoInstrumento();
  let original = null, ativo = null;
  let bendCents = 0, abre = 0;
  const vozes = [];

  const nivel = ctx.createGain(); nivel.gain.value = 1;
  const filtro = ctx.createBiquadFilter();
  const shaper = ctx.createWaveShaper(); shaper.oversample = '2x';
  const trem = ctx.createGain(); trem.gain.value = 1;
  const master = ctx.createGain();
  nivel.connect(filtro); filtro.connect(shaper); shaper.connect(trem); trem.connect(master); master.connect(destino);

  const envDelay = ctx.createGain(), linha = ctx.createDelay(1.2), escuro = ctx.createBiquadFilter(), volta = ctx.createGain();
  linha.delayTime.value = DELAY_S; escuro.type = 'lowpass'; escuro.frequency.value = DELAY_ESCURO; volta.gain.value = DELAY_VOLTA;
  trem.connect(envDelay); envDelay.connect(linha); linha.connect(escuro); escuro.connect(volta); volta.connect(linha); escuro.connect(master);

  const envReverb = ctx.createGain(), conv = ctx.createConvolver();
  conv.buffer = respostaReverb(ctx);
  trem.connect(envReverb); envReverb.connect(conv); conv.connect(master);

  // vibrato e tremolo do joystick (para cima)
  const lfo = ctx.createOscillator(); lfo.frequency.value = LFO_HZ;
  const vib = ctx.createGain(); vib.gain.value = 0;
  const tremProf = ctx.createGain(); tremProf.gain.value = 0;
  lfo.connect(vib); lfo.connect(tremProf); tremProf.connect(trem.gain); lfo.start();

  // joystick para baixo: além de abrir o filtro, soma agudos saturados, senão com o filtro todo aberto nada mudaria
  const brilhoHP = ctx.createBiquadFilter(), brilhoSat = ctx.createWaveShaper(), brilhoG = ctx.createGain();
  brilhoHP.type = 'highpass'; brilhoHP.frequency.value = 1800; brilhoSat.curve = curvaDrive(0.6); brilhoG.gain.value = 0;
  trem.connect(brilhoHP); brilhoHP.connect(brilhoSat); brilhoSat.connect(brilhoG); brilhoG.connect(master);

  const liso = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.015);
  const taxa = (nota) => taxaDaNota(nota, p);
  const aplicarCorte = () => liso(filtro.frequency, Math.min(20000, p.corte * 2 ** (abre * FILTRO_ABRE_OITAVAS)));

  function reprocessar() {
    if (!original) { ativo = null; return; }
    const brutos = Array.from({ length: original.numberOfChannels }, (_, i) => original.getChannelData(i));
    const canais = processarCanais(brutos, p);
    const b = new AudioBuffer({ length: original.length, numberOfChannels: canais.length, sampleRate: original.sampleRate });
    canais.forEach((c, i) => b.copyToChannel(c, i));
    ativo = b;
  }

  function definir(chave, v) {
    p[chave] = v;
    switch (chave) {
      case 'corte': aplicarCorte(); break;
      case 'ressonancia': liso(filtro.Q, v); break;
      case 'filtro': filtro.type = { LP: 'lowpass', BP: 'bandpass', HP: 'highpass' }[v]; break;
      case 'drive': shaper.curve = curvaDrive(v); break;
      case 'delay': liso(envDelay.gain, v); break;
      case 'reverb': liso(envReverb.gain, v); break;
      case 'master': liso(master.gain, v); break;
      case 'mistura': liso(nivel.gain, 1 - v); break;
      case 'reverso': case 'norm': reprocessar(); break;
      case 'loop': for (const x of vozes) x.fonte.loop = v; break;
      case 'pitch': case 'oct': case 'root':
        for (const x of vozes) liso(x.fonte.playbackRate, taxa(x.nota));
        break;
      default: break;
    }
  }

  function definirTudo(o) {
    for (const k of Object.keys(p)) if (o[k] !== undefined && k !== 'reverso' && k !== 'norm') definir(k, o[k]);
    p.reverso = !!o.reverso; p.norm = !!o.norm; reprocessar();
    // valores de partida sem rampa: importa para o que é renderizado logo depois
    filtro.frequency.value = p.corte; filtro.Q.value = p.ressonancia; envDelay.gain.value = p.delay;
    envReverb.gain.value = p.reverb; master.gain.value = p.master; nivel.gain.value = 1 - p.mistura;
  }

  function carregar(buffer) { original = buffer; reprocessar(); }

  function terminar(v) {
    const i = vozes.indexOf(v); if (i >= 0) vozes.splice(i, 1);
    try { v.fonte.disconnect(); v.env.disconnect(); vib.disconnect(v.fonte.detune); } catch { /* já solta */ }
  }

  function soltarVoz(v, quando = ctx.currentTime, tempo = p.release) {
    if (v.soltando) return;
    v.soltando = true;
    const g = v.env.gain;
    g.cancelAndHoldAtTime(quando);
    g.linearRampToValueAtTime(0, quando + tempo);
    try { v.fonte.stop(quando + tempo + 0.01); } catch { /* já parou */ }
  }

  function tocar(nota, vel, quando = ctx.currentTime) {
    if (!ativo) return null;
    const ligadas = vozes.filter((x) => !x.soltando);
    for (const x of ligadas) if (x.nota === nota) soltarVoz(x, quando, 0.02);
    const restantes = vozes.filter((x) => !x.soltando);
    if (restantes.length >= VOZES) soltarVoz(restantes[0], quando, 0.01);   // a mais antiga cede

    const fonte = ctx.createBufferSource();
    fonte.buffer = ativo; fonte.loop = p.loop;
    fonte.playbackRate.value = taxa(nota);
    fonte.detune.value = bendCents;
    vib.connect(fonte.detune);
    const env = ctx.createGain(), pico = Math.max(0, Math.min(1, vel / 127));
    const g = env.gain;
    g.setValueAtTime(0, quando);
    g.linearRampToValueAtTime(pico, quando + p.ataque);
    g.linearRampToValueAtTime(pico * p.sustain, quando + p.ataque + p.decaimento);
    fonte.connect(env); env.connect(nivel);
    const v = { fonte, env, nota, soltando: false };
    fonte.onended = () => terminar(v);
    fonte.start(quando);
    vozes.push(v);
    return v;
  }

  function soltar(nota, quando = ctx.currentTime) { for (const v of vozes) if (v.nota === nota && !v.soltando) soltarVoz(v, quando); }
  function soltarTudo(quando = ctx.currentTime) { for (const v of [...vozes]) soltarVoz(v, quando); }
  function bend(cents) { bendCents = cents; for (const v of vozes) liso(v.fonte.detune, cents); }
  function mod(x) { liso(vib.gain, x * VIBRATO_CENTS); liso(tremProf.gain, x * TREMOLO); }
  function brilho(x) { abre = x; aplicarCorte(); liso(brilhoG.gain, x * 0.6); }

  definirTudo(p);
  return {
    carregar, definir, definirTudo, tocar, soltar, soltarTudo, bend, mod, brilho,
    get temSom() { return !!ativo; },
    get vozes() { return vozes.filter((v) => !v.soltando).length; },
    get vozesTotal() { return vozes.length; },
    get params() { return { ...p }; },
    get buffer() { return ativo; },
  };
}
