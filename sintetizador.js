// Motor de síntese polifônico para as receitas de timbres.js. Funciona em AudioContext e em OfflineAudioContext.
import { TIMBRES, PARAMETROS, paraReal, parametrosIniciais } from './timbres.js';

const VOZES_MAX = 8;
const MIN = 0.0001;
const freqDe = (nota) => 440 * 2 ** ((nota - 69) / 12);

const MOLHADO = 0.12;                     // nível dos agudos somados, medido para o volume não saltar

export function criarSintetizador(ctx, destino, timbres = TIMBRES) {
  const barramentos = new Map();          // índice do timbre → nós do barramento
  const parametros = timbres.map(parametrosIniciais);
  const ondas = new Map();                // índice → PeriodicWave
  let atual = 0;
  let bendCents = 0;
  let modExtra = 0;                       // joystick Y para cima, 0..1 (vibrato)
  // Saída do sintetizador. Joystick Y para baixo = brilho: abre o filtro das vozes e soma por cima os agudos de uma cópia saturada, que existem mesmo nos timbres
  // de energia grave (piano elétrico, órgão, pífano), onde só abrir o filtro não se ouvia. Para cima = vibrato + tremolo. A bateria não passa por aqui.
  let aberturaExtra = 0;
  const saidaEntrada = ctx.createGain();
  const brilhoSeco = ctx.createGain(); brilhoSeco.gain.value = 1;
  const brilhoMolhado = ctx.createGain(); brilhoMolhado.gain.value = 0;
  const brilhoSat = ctx.createWaveShaper(); brilhoSat.oversample = '2x';
  { const n = 2048, c = new Float32Array(n), D = 40; for (let i = 0; i < n; i++) c[i] = Math.tanh(D * ((i / (n - 1)) * 2 - 1)); brilhoSat.curve = c; }
  const saidaGanho = ctx.createGain(); saidaGanho.gain.value = 1;
  saidaEntrada.connect(brilhoSeco); brilhoSeco.connect(saidaGanho);
  const brilhoAgudos = ctx.createBiquadFilter(); brilhoAgudos.type = 'highpass'; brilhoAgudos.frequency.value = 1000; brilhoAgudos.Q.value = 0.7;   // só os agudos criados entram: o volume do original fica
  saidaEntrada.connect(brilhoSat); brilhoSat.connect(brilhoAgudos); brilhoAgudos.connect(brilhoMolhado); brilhoMolhado.connect(saidaGanho);
  saidaGanho.connect(destino);
  const vozes = [];                       // {nota, timbre, nos, fontes, inicio, soltando, filtros, vca, corteBase, ...}
  const pilhaMono = [];                   // notas presas no modo mono

  // ruído branco de 2 s, criado uma vez: sopro, fole, unha (receitas com `ruido`)
  const ruidoBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  { const d = ruidoBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  // LFO de vibrato compartilhado
  const lfo = ctx.createOscillator(); lfo.frequency.value = 5;
  const lfoGanho = ctx.createGain(); lfoGanho.gain.value = 0;
  const tremGanho = ctx.createGain(); tremGanho.gain.value = 0;
  lfo.connect(lfoGanho); lfo.connect(tremGanho); tremGanho.connect(saidaGanho.gain); lfo.start();

  function curvaSaturacao(quantidade) {
    const n = 1024, curva = new Float32Array(n);
    const drive = 1 + quantidade * 20, norm = Math.tanh(drive);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curva[i] = quantidade > 0 ? Math.tanh(x * drive) / norm : x; }
    return curva;
  }

  function barramento(i) {
    if (barramentos.has(i)) return barramentos.get(i);
    const t = timbres[i], p = parametros[i];
    const entrada = ctx.createGain();
    const sat = ctx.createWaveShaper(); sat.curve = curvaSaturacao(t.saturacao || 0); sat.oversample = t.saturacao ? '2x' : 'none';
    // chorus: seco + duas linhas de atraso moduladas
    const mistura = ctx.createGain();
    const seco = ctx.createGain(); seco.gain.value = 1;
    const atrasos = [[0.012, 0.7, 0.0025], [0.019, 0.9, 0.0035]].map(([base, f, prof]) => {
      const d = ctx.createDelay(0.1); d.delayTime.value = base;
      const w = ctx.createGain(); w.gain.value = 0;
      const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = prof;
      o.connect(g); g.connect(d.delayTime); o.start();
      sat.connect(d); d.connect(w); w.connect(mistura);
      return { d, w };
    });
    sat.connect(seco); seco.connect(mistura);
    // tremolo
    const trem = ctx.createGain(); trem.gain.value = 1;
    if (t.tremolo) {
      trem.gain.value = 1 - t.tremolo.profundidade / 2;
      const o = ctx.createOscillator(); o.frequency.value = t.tremolo.freq; const g = ctx.createGain(); g.gain.value = t.tremolo.profundidade / 2;
      o.connect(g); g.connect(trem.gain); o.start();
    }
    const saida = ctx.createGain(); saida.gain.value = p.volume * (t.reforco ?? 1);   // reforco: som curto que não alcança o nível só com o volume
    entrada.connect(sat); mistura.connect(trem); trem.connect(saida); saida.connect(saidaEntrada);
    // eco (`eco`): repetições que vão escurecendo, como o eco do SNES
    if (t.eco) {
      const d = ctx.createDelay(1.2); d.delayTime.value = t.eco.tempo;
      const escuro = ctx.createBiquadFilter(); escuro.type = 'lowpass'; escuro.frequency.value = 2600; escuro.Q.value = 0.5;
      const volta = ctx.createGain(); volta.gain.value = t.eco.realimentacao;
      const molhado = ctx.createGain(); molhado.gain.value = t.eco.nivel;
      mistura.connect(d); d.connect(escuro); escuro.connect(volta); volta.connect(d); escuro.connect(molhado); molhado.connect(trem);
    }
    const b = { entrada, sat, atrasos, trem, saida };
    barramentos.set(i, b);
    aplicarModulacao(i);
    return b;
  }

  function aplicarModulacao(i) {
    const t = timbres[i], p = parametros[i], b = barramentos.get(i);
    if (b) { const wet = (t.chorus || 0) * (0.4 + 0.6 * p.modulacao) * 0.6; for (const a of b.atrasos) a.w.gain.setTargetAtTime(wet, ctx.currentTime, 0.02); }
    if (i === atual) {
      const cents = (t.lfo?.vibrato || 0) * (0.5 + p.modulacao) + modExtra * 70;
      lfoGanho.gain.setTargetAtTime(cents, ctx.currentTime, 0.02);
      lfo.frequency.setTargetAtTime(t.lfo?.freq || 5, ctx.currentTime, 0.05);
    }
  }

  function onda(i) {
    if (ondas.has(i)) return ondas.get(i);
    const h = timbres[i].aditivo.harmonicos;
    const real = new Float32Array(h.length), imag = new Float32Array(h.length);
    for (let k = 1; k < h.length; k++) imag[k] = h[k];
    const w = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    ondas.set(i, w);
    return w;
  }

  function reais(i) {
    const p = parametros[i];
    return Object.fromEntries(PARAMETROS.map((k) => [k, paraReal(k, p[k])]));
  }

  function tocar(nota, vel, quando = ctx.currentTime) {
    const i = atual, t = timbres[i], p = reais(i), b = barramento(i);
    const velN = Math.min(1, Math.max(0, vel / 127));
    const velAmp = (1 - t.velocidade.amp) + t.velocidade.amp * velN * velN;
    const velFiltro = (1 - t.velocidade.filtro) + t.velocidade.filtro * velN;

    // mono: desliza a voz presa em vez de criar outra
    if (t.mono) {
      const presa = vozes.find((v) => v.timbre === i && !v.soltando);
      pilhaMono.push(nota);
      if (presa) { deslizar(presa, nota, quando, t.glide || 0); return presa; }
    }
    // mesma nota: solta a antiga rápido
    for (const v of vozes) if (v.nota === nota && v.timbre === i && !v.soltando) soltarVoz(v, quando, 0.02);
    const ativas = vozes.filter((v) => !v.soltando);
    if (ativas.length >= VOZES_MAX) soltarVoz(ativas.reduce((a, c) => (a.inicio < c.inicio ? a : c)), quando, 0.02);

    const f0 = freqDe(nota);
    const fontes = [], osciladores = [], paramsFreq = [];
    const filtros = [];
    const f1 = ctx.createBiquadFilter(); f1.type = t.filtro.tipo; f1.Q.value = p.ressonancia; filtros.push(f1);
    let ultimoFiltro = f1;
    if (t.filtro.polos === 4) { const f2 = ctx.createBiquadFilter(); f2.type = t.filtro.tipo; f2.Q.value = Math.max(0.5, p.ressonancia * 0.4); f1.connect(f2); filtros.push(f2); ultimoFiltro = f2; }
    const vca = ctx.createGain(); vca.gain.value = MIN;
    ultimoFiltro.connect(vca); vca.connect(b.entrada);

    const ligarOsc = (osc, nivel) => {
      const g = ctx.createGain(); g.gain.value = nivel;
      osc.connect(g); g.connect(f1); lfoGanho.connect(osc.detune); osc.start(quando);
      fontes.push(osc); osciladores.push(osc);
    };
    for (const o of t.osciladores || []) {
      const osc = ctx.createOscillator(); osc.type = o.tipo;
      osc.frequency.value = f0 * 2 ** (o.oitava || 0); osc.detune.value = (o.detune || 0) + bendCents;
      osc._detuneBase = o.detune || 0; osc._razao = 2 ** (o.oitava || 0);
      ligarOsc(osc, o.nivel);
    }
    if (t.aditivo) {
      const osc = ctx.createOscillator(); osc.setPeriodicWave(onda(i)); osc.frequency.value = f0; osc.detune.value = bendCents; osc._detuneBase = 0; osc._razao = 1;
      ligarOsc(osc, 0.6);
    }
    if (t.fm) {
      const portadoras = t.fm.portadoras.map((c) => {
        const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f0 * c.razao; osc.detune.value = (c.detune || 0) + bendCents;
        osc._detuneBase = c.detune || 0; osc._razao = c.razao; ligarOsc(osc, c.nivel); return osc;
      });
      const escalaIndice = 0.35 + 0.65 * velN * velN;
      for (const m of t.fm.moduladores) {
        const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f0 * m.razao; osc.detune.value = bendCents; osc._detuneBase = 0; osc._razao = m.razao;
        const g = ctx.createGain();
        const pico = m.indice * escalaIndice * f0 * m.razao;        // desvio em Hz = índice × freq do modulador
        g.gain.setValueAtTime(pico, quando);
        g.gain.setTargetAtTime(Math.max(pico * (m.sustain || 0), MIN), quando + 0.005, m.decaimento / 3);
        osc.connect(g);
        for (const c of portadoras) g.connect(c.frequency);
        lfoGanho.connect(osc.detune); osc.start(quando); fontes.push(osc); osciladores.push(osc); paramsFreq.push(g);
      }
    }
    if (t.percussao) {
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f0 * t.percussao.harmonico; osc._detuneBase = 0; osc._razao = t.percussao.harmonico;
      const g = ctx.createGain(); g.gain.setValueAtTime(t.percussao.nivel, quando); g.gain.setTargetAtTime(MIN, quando, t.percussao.decaimento / 3);
      osc.connect(g); g.connect(f1); osc.start(quando); osc.stop(quando + t.percussao.decaimento * 3 + 0.1); fontes.push(osc); osciladores.push(osc);
    }
    // ruído com filtro e envelope próprios (sopro, fole, unha): entra antes do filtro principal, para o knob de corte valer
    const extras = [];
    let ruidoGanho = null, ruidoRelease = p.release;
    if (t.ruido) {
      const r = t.ruido, e = r.env;
      const fonte = ctx.createBufferSource(); fonte.buffer = ruidoBuffer; fonte.loop = true;
      const fr = ctx.createBiquadFilter(); fr.type = r.filtro; fr.Q.value = r.q ?? 1;
      fr.frequency.value = Math.min(18000, r.freq * 2 ** ((r.acompanhaTeclado || 0) * (nota - 60) / 12));
      ruidoGanho = ctx.createGain();
      // o filtro tira muita energia do ruído branco: compensa para `nivel` 1 ≈ um oscilador em nível 1 (medido)
      const compensa = r.filtro === 'bandpass' ? 3.5 + 2.4 * (r.q ?? 1) : r.filtro === 'lowpass' ? 5.4 : 1.9;
      const nivel = Math.max(MIN, r.nivel * compensa * velAmp);
      ruidoGanho.gain.setValueAtTime(MIN, quando);
      ruidoGanho.gain.linearRampToValueAtTime(nivel, quando + Math.max(0.001, e.a));
      ruidoGanho.gain.setTargetAtTime(Math.max(nivel * e.s, MIN), quando + Math.max(0.001, e.a), Math.max(0.005, e.d) / 3);
      fonte.connect(fr); fr.connect(ruidoGanho); ruidoGanho.connect(f1);
      fonte.start(quando); fontes.push(fonte); extras.push(fr, ruidoGanho);
      if (e.r != null) ruidoRelease = e.r;
    }
    // envelope de altura: a nota começa `inicio` cents fora e chega em `tempo` (scoop do sopro, "uhn" da cuíca)
    if (t.envTom) {
      for (const osc of osciladores) {
        const base = (osc._detuneBase || 0) + bendCents;
        osc.detune.setValueAtTime(base + t.envTom.inicio, quando);
        osc.detune.setTargetAtTime(base, quando, Math.max(0.005, t.envTom.tempo) / 3);
      }
    }

    // envelope do filtro
    const corteBase = Math.min(18000, p.corte * 2 ** ((t.filtro.acompanhaTeclado || 0) * (nota - 60) / 12) * 2 ** (2 * aberturaExtra));
    const pico = Math.min(18000, corteBase + (t.filtro.envQuantidade || 0) * velFiltro);
    const ef = t.envFiltro;
    for (const f of filtros) {
      f.frequency.setValueAtTime(corteBase, quando);
      f.frequency.linearRampToValueAtTime(pico, quando + Math.max(0.001, ef.a));
      f.frequency.setTargetAtTime(corteBase + (pico - corteBase) * ef.s, quando + Math.max(0.001, ef.a), Math.max(0.005, ef.d) / 3);
    }
    // envelope de amplitude
    const amp = Math.max(MIN, velAmp * 0.4);
    vca.gain.setValueAtTime(MIN, quando);
    vca.gain.linearRampToValueAtTime(amp, quando + Math.max(0.001, p.ataque));
    vca.gain.setTargetAtTime(Math.max(amp * p.sustain, MIN), quando + Math.max(0.001, p.ataque), Math.max(0.005, p.decaimento) / 3);

    const voz = { nota, timbre: i, fontes, osciladores, filtros, extras, ruidoGanho, ruidoRelease, vca, corteBase, inicio: quando, soltando: false, release: p.release, releaseFiltro: ef.r, amp };
    vozes.push(voz);
    return voz;
  }

  function deslizar(voz, nota, quando, glide) {
    const f0 = freqDe(nota);
    for (const osc of voz.osciladores) {
      const alvo = f0 * (osc._razao || 1);
      if (glide > 0) osc.frequency.setTargetAtTime(alvo, quando, glide / 3); else osc.frequency.setValueAtTime(alvo, quando);
    }
    voz.nota = nota;
  }

  function soltarVoz(voz, quando = ctx.currentTime, release = voz.release) {
    if (voz.soltando) return;
    voz.soltando = true;
    const g = voz.vca.gain;
    g.cancelScheduledValues(quando);
    g.setValueAtTime(Math.max(g.value, MIN), quando);
    g.setTargetAtTime(MIN, quando, Math.max(0.005, release) / 3);
    for (const f of voz.filtros) { f.frequency.cancelScheduledValues(quando); f.frequency.setValueAtTime(f.frequency.value, quando); f.frequency.setTargetAtTime(voz.corteBase, quando, Math.max(0.005, voz.releaseFiltro) / 3); }
    let releaseRuido = 0;
    if (voz.ruidoGanho) {
      releaseRuido = Math.max(0.005, voz.ruidoRelease ?? release);
      const rg = voz.ruidoGanho.gain;
      rg.cancelScheduledValues(quando); rg.setValueAtTime(Math.max(rg.value, MIN), quando); rg.setTargetAtTime(MIN, quando, releaseRuido / 3);
    }
    const fim = quando + Math.max(release, releaseRuido) * 1.5 + 0.1;
    for (const f of voz.fontes) { try { f.stop(fim); } catch { /* já parou */ } }
    voz.fontes[0].onended = () => {
      const k = vozes.indexOf(voz); if (k >= 0) vozes.splice(k, 1);
      for (const f of voz.fontes) f.disconnect();
      for (const f of voz.filtros) f.disconnect();
      for (const x of voz.extras || []) x.disconnect();
      voz.vca.disconnect();
    };
  }

  function soltar(nota, quando = ctx.currentTime) {
    const t = timbres[atual];
    if (t.mono) {
      const k = pilhaMono.lastIndexOf(nota); if (k >= 0) pilhaMono.splice(k, 1);
      const presa = vozes.find((v) => v.timbre === atual && !v.soltando);
      if (presa && presa.nota === nota) {
        if (pilhaMono.length) deslizar(presa, pilhaMono[pilhaMono.length - 1], quando, t.glide || 0);
        else soltarVoz(presa, quando);
      }
    }
    // vozes polifônicas com essa nota, de qualquer timbre (a tecla pode ter sido presa antes de trocar de timbre)
    for (const v of vozes) if (v.nota === nota && !v.soltando && !timbres[v.timbre].mono) soltarVoz(v, quando);
  }

  function soltarTudo(quando = ctx.currentTime) { for (const v of vozes) if (!v.soltando) soltarVoz(v, quando); pilhaMono.length = 0; }

  function bend(cents) {
    bendCents = cents;
    for (const v of vozes) for (const o of v.osciladores) o.detune.setTargetAtTime((o._detuneBase || 0) + cents, ctx.currentTime, 0.005);
  }

  function mod(x) { modExtra = Math.min(1, Math.max(0, x)); aplicarModulacao(atual); tremGanho.gain.setTargetAtTime(modExtra * 0.3, ctx.currentTime, 0.02); }

  /** Joystick para baixo: brilho (0 = receita; 1 = filtro duas oitavas acima e cópia saturada na mistura). */
  function brilho(x) {
    aberturaExtra = Math.min(1, Math.max(0, x));
    const t = timbres[atual], p = reais(atual), agora = ctx.currentTime;
    for (const v of vozes) if (v.timbre === atual && !v.soltando) {
      v.corteBase = Math.min(18000, p.corte * 2 ** ((t.filtro.acompanhaTeclado || 0) * (v.nota - 60) / 12) * 2 ** (2 * aberturaExtra));
      for (const f of v.filtros) f.frequency.setTargetAtTime(v.corteBase, agora, 0.02);
    }
    brilhoMolhado.gain.setTargetAtTime(aberturaExtra * MOLHADO, agora, 0.02);
  }

  function definirTimbre(i) {
    if (i < 0 || i >= timbres.length || i === atual) return false;
    // vozes mono do timbre antigo soltam; polifônicas terminam sozinhas
    if (timbres[atual].mono) soltarTudo();
    atual = i; barramento(i); aplicarModulacao(i);
    return true;
  }

  function definirParametro(chave, x, i = atual) {
    if (!PARAMETROS.includes(chave)) return;
    parametros[i][chave] = Math.min(1, Math.max(0, x));
    const p = reais(i), b = barramentos.get(i), t = timbres[i];
    const agora = ctx.currentTime;
    if (chave === 'volume' && b) b.saida.gain.setTargetAtTime(p.volume * (t.reforco ?? 1), agora, 0.02);
    if (chave === 'modulacao') aplicarModulacao(i);
    if (chave === 'corte' || chave === 'ressonancia') {
      for (const v of vozes) if (v.timbre === i && !v.soltando) {
        const corteBase = Math.min(18000, p.corte * 2 ** ((t.filtro.acompanhaTeclado || 0) * (v.nota - 60) / 12));
        v.corteBase = corteBase;
        for (const f of v.filtros) { if (chave === 'corte') f.frequency.setTargetAtTime(corteBase, agora, 0.02); else f.Q.setTargetAtTime(p.ressonancia, agora, 0.02); }
      }
    }
  }

  barramento(0);
  return {
    tocar, soltar, soltarTudo, bend, mod, brilho, definirTimbre, definirParametro,
    get timbre() { return atual; }, get timbres() { return timbres; }, get parametros() { return parametros; },
    get vozes() { return vozes.filter((v) => !v.soltando).length; }, get vozesTotal() { return vozes.length; },
    get _vozes() { return vozes; },
  };
}
