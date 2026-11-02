// O motor do instrumento: som importado e três osciladores nas teclas, com envelope, filtro, drive e efeitos.
// Funciona em AudioContext e em OfflineAudioContext; `quando` permite agendar notas para as medições.
import { padraoInstrumento, processarCanais, taxaDaNota } from './sampler-calculos.js';
import { criarEfeitos } from './efeitos.js';
import { harmonicos } from './ondas.js';

const LFO_HZ = 5.5, VIBRATO_CENTS = 70, TREMOLO = 0.3, FILTRO_ABRE_OITAVAS = 2;

function curvaDrive(q) {
  if (q <= 0) return null;
  const k = 1 + q * 14, n = 2049, c = new Float32Array(n), t = Math.tanh(k);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(k * ((i / (n - 1)) * 2 - 1)) / t;
  return c;
}

export function criarSampler(ctx, destino) {
  const p = padraoInstrumento();
  let original = null, ativo = null;
  let bendCents = 0, abre = 0, ultimaNota = null;
  const vozes = [], fatiasTocando = [], ondasCache = new Map();

  const nivelSample = ctx.createGain(), nivelSynth = ctx.createGain();
  const filtro = ctx.createBiquadFilter();
  const shaper = ctx.createWaveShaper(); shaper.oversample = '2x';
  const trem = ctx.createGain(); trem.gain.value = 1;
  const master = ctx.createGain();
  master.connect(destino);
  const fx = criarEfeitos(ctx, master);
  nivelSample.connect(filtro); nivelSynth.connect(filtro); filtro.connect(shaper); shaper.connect(trem); trem.connect(fx.entrada);

  // joystick para cima: vibrato e tremolo
  const lfo = ctx.createOscillator(); lfo.frequency.value = LFO_HZ;
  const vib = ctx.createGain(); vib.gain.value = 0;
  const tremProf = ctx.createGain(); tremProf.gain.value = 0;
  lfo.connect(vib); lfo.connect(tremProf); tremProf.connect(trem.gain); lfo.start();

  // joystick para baixo: além de abrir o filtro, soma agudos saturados, senão com o filtro todo aberto nada mudaria
  const brilhoHP = ctx.createBiquadFilter(), brilhoSat = ctx.createWaveShaper(), brilhoG = ctx.createGain();
  brilhoHP.type = 'highpass'; brilhoHP.frequency.value = 1800; brilhoSat.curve = curvaDrive(0.6); brilhoG.gain.value = 0;
  trem.connect(brilhoHP); brilhoHP.connect(brilhoSat); brilhoSat.connect(brilhoG); brilhoG.connect(master);

  // textura: laço de fundo que entra enquanto há nota presa
  const texG = ctx.createGain(); texG.gain.value = 0; texG.connect(filtro);
  let texFonte = null;

  const liso = (param, v) => param.setTargetAtTime(v, ctx.currentTime, 0.015);
  const taxa = (nota) => taxaDaNota(nota, p);
  const hzDaNota = (nota) => 440 * 2 ** ((nota + 12 * p.oct + p.pitch - 69) / 12);
  const aplicarCorte = () => liso(filtro.frequency, Math.min(20000, p.corte * 2 ** (abre * FILTRO_ABRE_OITAVAS)));
  const niveis = () => { liso(nivelSample.gain, 1 - p.mistura); liso(nivelSynth.gain, p.mistura); };
  const centsBend = (c) => (c / 200) * p.bendSt * 100;

  function ondaPeriodica(o) {
    const chave = `${o.onda}|${o.posicao.toFixed(2)}|${o.pw.toFixed(2)}`;
    if (!ondasCache.has(chave)) {
      if (ondasCache.size > 300) ondasCache.clear();
      const { re, im } = harmonicos(o.onda, o.posicao, o.pw);
      ondasCache.set(chave, ctx.createPeriodicWave(re, im));
    }
    return ondasCache.get(chave);
  }

  function reprocessar() {
    if (!original) { ativo = null; return; }
    const brutos = Array.from({ length: original.numberOfChannels }, (_, i) => original.getChannelData(i));
    const canais = processarCanais(brutos, p);
    const b = new AudioBuffer({ length: canais[0].length, numberOfChannels: canais.length, sampleRate: original.sampleRate });
    canais.forEach((c, i) => b.copyToChannel(c, i));
    ativo = b;
  }

  function atualizarOsciladoresVivos() {
    for (const v of vozes) for (const l of v.camadas) {
      const o = p.oscs[l.i]; if (!o) continue;
      l.ganho.gain.setTargetAtTime(o.on ? (o.nivel / Math.sqrt(l.nos.length)) * l.escala : 0, ctx.currentTime, 0.015);
      for (const n of l.nos) {
        n.setPeriodicWave(ondaPeriodica(o));
        n.detune.setTargetAtTime(centsBend(bendCents) + o.pitch * 100 + o.detune + n.espalha, ctx.currentTime, 0.015);
      }
    }
  }

  function definir(chave, v) {
    p[chave] = v;
    switch (chave) {
      case 'corte': aplicarCorte(); break;
      case 'ressonancia': liso(filtro.Q, v); break;
      case 'filtro': filtro.type = { LP: 'lowpass', BP: 'bandpass', HP: 'highpass' }[v]; break;
      case 'drive': shaper.curve = curvaDrive(v); break;
      case 'delay': fx.definirDelay(v); break;
      case 'reverb': fx.definirReverb(v); break;
      case 'master': liso(master.gain, v); break;
      case 'mistura': niveis(); break;
      case 'reverso': case 'norm': case 'estica': reprocessar(); break;
      case 'loop': for (const x of vozes) if (x.fonte) x.fonte.loop = v; break;
      case 'pitch': case 'oct': case 'root':
        for (const x of vozes) if (x.fonte) liso(x.fonte.playbackRate, taxa(x.nota));
        for (const x of vozes) for (const l of x.camadas) for (const n of l.nos) liso(n.frequency, hzDaNota(x.nota));
        break;
      case 'oscs': atualizarOsciladoresVivos(); break;
      case 'fx': fx.definirFx(v); break;
      case 'bypass': fx.definirBypass(v); break;
      case 'eq': fx.definirEq(v); break;
      case 'tape': fx.definirTape(v); break;
      case 'textura': ajustarTextura(); break;
      default: break;
    }
  }

  function definirTudo(o) {
    for (const k of Object.keys(p)) if (o[k] !== undefined && !['reverso', 'norm', 'estica'].includes(k)) definir(k, o[k]);
    p.reverso = !!o.reverso; p.norm = !!o.norm; p.estica = o.estica ?? 1; reprocessar();
    // valores de partida sem rampa: importa para o que é renderizado logo depois
    filtro.frequency.value = p.corte; filtro.Q.value = p.ressonancia; master.gain.value = p.master;
    nivelSample.gain.value = 1 - p.mistura; nivelSynth.gain.value = p.mistura; fx.fixar();
  }

  function carregar(buffer) { original = buffer; reprocessar(); }

  function terminar(v) {
    const i = vozes.indexOf(v); if (i >= 0) vozes.splice(i, 1);
    try { v.envS?.disconnect(); v.envO?.disconnect(); } catch { /* já solto */ }
    for (const l of v.camadas) for (const n of l.nos) try { vib.disconnect(n.detune); n.disconnect(); } catch { /* já solto */ }
    if (v.fonte) try { vib.disconnect(v.fonte.detune); v.fonte.disconnect(); } catch { /* já solto */ }
    v.mod?.forEach((m) => { try { m.disconnect(); } catch { /* já solto */ } });
    ajustarTextura();
  }

  function soltarVoz(v, quando = ctx.currentTime, forcado = null) {
    if (v.soltando) return;
    v.soltando = true;
    const tS = forcado ?? p.release, tO = forcado ?? p.envS.r, fim = quando + Math.max(v.fonte ? tS : 0, v.camadas.length ? tO : 0);
    for (const [e, t] of [[v.envS, tS], [v.envO, tO]]) {
      if (!e) continue;
      e.gain.cancelAndHoldAtTime(quando);
      e.gain.linearRampToValueAtTime(0, quando + t);
    }
    try { v.fonte?.stop(fim + 0.01); } catch { /* já parou */ }
    for (const l of v.camadas) for (const n of l.nos) try { n.stop(fim + 0.01); } catch { /* já parou */ }
    v.mod?.forEach((m) => { try { m.stop?.(fim + 0.01); } catch { /* já parou */ } });
    ajustarTextura(quando);
  }

  function ajustarTextura(quando = ctx.currentTime) {
    const alvo = p.textura && vozes.some((v) => !v.soltando) ? p.textura.nivel : 0;
    texG.gain.setTargetAtTime(alvo, quando, alvo ? 0.1 : Math.max(0.05, p.release / 3));
  }

  function tocarSample(v, nota, pico, quando, deNota) {
    const fonte = ctx.createBufferSource();
    fonte.buffer = ativo; fonte.loop = p.loop;
    const alvo = taxa(nota);
    if (deNota !== null && p.glide > 0) {
      fonte.playbackRate.setValueAtTime(taxa(deNota), quando);
      fonte.playbackRate.exponentialRampToValueAtTime(alvo, quando + p.glide);
    } else fonte.playbackRate.value = alvo;
    fonte.detune.value = centsBend(bendCents);
    vib.connect(fonte.detune);
    const env = ctx.createGain(), g = env.gain;
    g.setValueAtTime(0, quando);
    g.linearRampToValueAtTime(pico, quando + p.ataque);
    g.linearRampToValueAtTime(pico * p.sustain, quando + p.ataque + p.decaimento);
    fonte.connect(env); env.connect(nivelSample);
    fonte.onended = () => { v.fonteAcabou = true; if (!v.camadas.length || v.soltando) terminar(v); };
    fonte.start(quando);
    v.fonte = fonte; v.envS = env;
  }

  function tocarOsciladores(v, nota, pico, quando, deNota) {
    const ligados = p.oscs.map((o, i) => [o, i]).filter(([o]) => o.on && o.nivel > 0);
    if (!ligados.length) return;
    const env = ctx.createGain(), g = env.gain, e = p.envS;
    g.setValueAtTime(0, quando);
    g.linearRampToValueAtTime(pico, quando + e.a);
    g.linearRampToValueAtTime(pico * e.s, quando + e.a + e.d);
    env.connect(nivelSynth);
    const f = hzDaNota(nota), f0 = deNota === null ? null : hzDaNota(deNota), escala = 0.6 / Math.sqrt(ligados.length);
    const notas = [];
    for (const [o, i] of ligados) {
      const ganho = ctx.createGain(), nos = [];
      for (let u = 0; u < o.unison; u++) {
        const n = ctx.createOscillator();
        n.setPeriodicWave(ondaPeriodica(o));
        n.espalha = o.unison > 1 ? (u / (o.unison - 1) - 0.5) * 24 : 0;
        if (f0 && p.glide > 0) { n.frequency.setValueAtTime(f0, quando); n.frequency.exponentialRampToValueAtTime(f, quando + p.glide); } else n.frequency.value = f;
        n.detune.value = centsBend(bendCents) + o.pitch * 100 + o.detune + n.espalha;
        vib.connect(n.detune);
        n.connect(ganho); n.start(quando);
        nos.push(n); notas.push(n);
      }
      ganho.gain.value = (o.nivel / Math.sqrt(nos.length)) * escala;
      ganho.connect(env);
      v.camadas.push({ i, nos, ganho, escala });
    }
    // FM: o oscilador B modula a frequência do A
    if (p.fm > 0 && p.oscs[0].on && p.oscs[1].on) {
      const b = p.oscs[1], m = ctx.createOscillator(), mg = ctx.createGain();
      m.setPeriodicWave(ondaPeriodica(b));
      m.frequency.value = f * 2 ** (b.pitch / 12);
      mg.gain.value = f * p.fm * 3;
      m.connect(mg);
      for (const l of v.camadas) if (l.i === 0) for (const n of l.nos) mg.connect(n.frequency);
      m.start(quando);
      v.mod = [m, mg];
    }
    notas[0].onended = () => { if (v.soltando || !v.fonte || v.fonteAcabou) terminar(v); };
    v.envO = env;
  }

  function tocar(nota, vel, quando = ctx.currentTime) {
    const querSample = !!ativo && p.mistura < 1, querSynth = p.mistura > 0 && p.oscs.some((o) => o.on);
    if (!querSample && !querSynth) return null;
    for (const x of vozes) if (x.nota === nota && !x.soltando) soltarVoz(x, quando, 0.02);
    const deNota = !p.poly && ultimaNota !== null && vozes.some((x) => !x.soltando) ? ultimaNota : null;
    const limite = p.poly ? p.vozes : 1;
    let vivas = vozes.filter((x) => !x.soltando);
    while (vivas.length >= limite) { soltarVoz(vivas[0], quando, p.poly ? 0.01 : Math.max(0.01, p.glide)); vivas = vozes.filter((x) => !x.soltando); }
    const v0 = Math.max(0, Math.min(1, vel / 127)), pico = 1 - p.sensVel + p.sensVel * v0;
    const v = { nota, soltando: false, camadas: [], fonte: null, envS: null, envO: null, mod: null, fonteAcabou: false };
    if (querSample) tocarSample(v, nota, pico, quando, deNota);
    if (querSynth) tocarOsciladores(v, nota, pico, quando, deNota);
    vozes.push(v);
    ultimaNota = nota;
    ajustarTextura(quando);
    return v;
  }

  /** Toca um pedaço do som, sem ligar para a nota: é o Chop nos pads. Em segundos. */
  function tocarFatia(inicio, duracao, vel, quando = ctx.currentTime) {
    if (!ativo) return;
    const fonte = ctx.createBufferSource(), env = ctx.createGain(), g = env.gain, pico = Math.max(0, Math.min(1, vel / 127));
    fonte.buffer = ativo;
    g.setValueAtTime(0, quando); g.linearRampToValueAtTime(pico, quando + 0.002);
    g.setValueAtTime(pico, quando + Math.max(0.003, duracao - 0.006)); g.linearRampToValueAtTime(0, quando + duracao);
    fonte.connect(env); env.connect(nivelSample);
    fatiasTocando.push(fonte);
    fonte.onended = () => { fatiasTocando.splice(fatiasTocando.indexOf(fonte), 1); try { env.disconnect(); } catch { /* já solto */ } };
    fonte.start(quando, inicio, duracao + 0.01);
  }

  function definirTextura(buffer) {
    try { texFonte?.stop(); texFonte?.disconnect(); } catch { /* já parou */ }
    texFonte = null;
    if (!buffer) return;
    texFonte = ctx.createBufferSource(); texFonte.buffer = buffer; texFonte.loop = true;
    texFonte.connect(texG); texFonte.start();
    ajustarTextura();
  }

  function soltar(nota, quando = ctx.currentTime) { for (const v of vozes) if (v.nota === nota && !v.soltando) soltarVoz(v, quando); }
  function soltarTudo(quando = ctx.currentTime) { for (const v of [...vozes]) soltarVoz(v, quando); }
  function bend(cents) {
    bendCents = cents;
    const c = centsBend(cents);
    for (const v of vozes) {
      if (v.fonte) liso(v.fonte.detune, c);
      for (const l of v.camadas) { const o = p.oscs[l.i]; for (const n of l.nos) liso(n.detune, c + o.pitch * 100 + o.detune + n.espalha); }
    }
  }
  function mod(x) { liso(vib.gain, x * VIBRATO_CENTS); liso(tremProf.gain, x * TREMOLO); }
  function brilho(x) { abre = x; aplicarCorte(); liso(brilhoG.gain, x * 0.6); }

  definirTudo(p);
  return {
    carregar, definir, definirTudo, tocar, soltar, soltarTudo, bend, mod, brilho, tocarFatia, definirTextura,
    get temSom() { return !!ativo; },
    get pronto() { return !!ativo || (p.mistura > 0 && p.oscs.some((o) => o.on)); },
    get vozes() { return vozes.filter((v) => !v.soltando).length; },
    get vozesTotal() { return vozes.length; },
    get params() { return { ...p }; },
    get buffer() { return ativo; },
  };
}
