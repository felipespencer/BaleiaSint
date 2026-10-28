// Som provisório: sintetizador simples (8 vozes) nas teclas e um estalo nos pads.
// Só existe para provar o caminho MIDI → áudio e medir latência; os timbres de verdade vêm nas Fases 2 e 3.

const VOZES = 8;

export function criarSom() {
  let ctx = null, mestre, compressor, analisador, lfo, lfoGanho, ruidoBuffer;
  let corte = 4000;            // Hz, knob 1
  let bendCents = 0;           // joystick X
  const vozes = [];            // {nota, osc, filtro, ganho, inicio}
  const amostra = new Float32Array(1024);

  function ligar() {
    if (ctx) return ctx;
    ctx = new AudioContext({ latencyHint: 'interactive' });
    mestre = ctx.createGain(); mestre.gain.value = 0.8;
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12; compressor.ratio.value = 4; compressor.attack.value = 0.003; compressor.release.value = 0.1;
    analisador = ctx.createAnalyser(); analisador.fftSize = 1024;
    mestre.connect(compressor); compressor.connect(analisador); analisador.connect(ctx.destination);
    lfo = ctx.createOscillator(); lfo.frequency.value = 5;
    lfoGanho = ctx.createGain(); lfoGanho.gain.value = 0;
    lfo.connect(lfoGanho); lfo.start();
    const n = Math.floor(ctx.sampleRate * 0.06);
    ruidoBuffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruidoBuffer.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }

  const freq = (nota) => 440 * 2 ** ((nota - 69) / 12);
  const volumeDe = (vel) => (vel / 127) ** 2;

  function remover(voz) {
    const i = vozes.indexOf(voz);
    if (i >= 0) vozes.splice(i, 1);
  }

  function soltar(voz, agora = ctx.currentTime, tempo = 0.2) {
    if (voz.soltando) return;
    voz.soltando = true;
    const g = voz.ganho.gain;
    g.cancelScheduledValues(agora);
    g.setValueAtTime(Math.max(g.value, 0.0001), agora);
    g.exponentialRampToValueAtTime(0.0001, agora + tempo);
    voz.osc.stop(agora + tempo + 0.05);
    voz.osc.onended = () => { remover(voz); voz.osc.disconnect(); voz.filtro.disconnect(); voz.ganho.disconnect(); };
  }

  function teclaOn(nota, vel) {
    if (!ctx) return;
    const agora = ctx.currentTime;
    for (const v of vozes) if (v.nota === nota && !v.soltando) soltar(v, agora, 0.02);
    const ativas = vozes.filter((v) => !v.soltando);
    if (ativas.length >= VOZES) {
      const maisVelha = ativas.reduce((a, b) => (a.inicio < b.inicio ? a : b));
      soltar(maisVelha, agora, 0.02);
    }
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq(nota); osc.detune.value = bendCents;
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = corte; filtro.Q.value = 1;
    const ganho = ctx.createGain();
    const alvo = volumeDe(vel) * 0.5;
    ganho.gain.setValueAtTime(0.0001, agora);
    ganho.gain.linearRampToValueAtTime(alvo, agora + 0.005);
    ganho.gain.exponentialRampToValueAtTime(Math.max(alvo * 0.6, 0.0001), agora + 0.155);
    osc.connect(filtro); filtro.connect(ganho); ganho.connect(mestre);
    lfoGanho.connect(osc.detune);
    osc.start(agora);
    vozes.push({ nota, osc, filtro, ganho, inicio: agora, soltando: false });
  }

  function teclaOff(nota) {
    if (!ctx) return;
    for (const v of vozes) if (v.nota === nota && !v.soltando) soltar(v);
  }

  function pad(indice, vel) {
    if (!ctx) return;
    const agora = ctx.currentTime, vol = volumeDe(vel);
    const ruido = ctx.createBufferSource(); ruido.buffer = ruidoBuffer;
    const gr = ctx.createGain();
    gr.gain.setValueAtTime(vol * 0.5, agora);
    gr.gain.exponentialRampToValueAtTime(0.0001, agora + 0.06);
    ruido.connect(gr); gr.connect(mestre); ruido.start(agora); ruido.stop(agora + 0.07);
    const seno = ctx.createOscillator(); seno.type = 'sine';
    seno.frequency.setValueAtTime(150 + indice * 20, agora);
    seno.frequency.exponentialRampToValueAtTime(50, agora + 0.12);
    const gs = ctx.createGain();
    gs.gain.setValueAtTime(vol * 0.9, agora);
    gs.gain.exponentialRampToValueAtTime(0.0001, agora + 0.12);
    seno.connect(gs); gs.connect(mestre); seno.start(agora); seno.stop(agora + 0.13);
    ruido.onended = () => { ruido.disconnect(); gr.disconnect(); };
    seno.onended = () => { seno.disconnect(); gs.disconnect(); };
  }

  function bend(valor) {
    bendCents = (valor / 8192) * 200;
    if (!ctx) return;
    for (const v of vozes) v.osc.detune.setTargetAtTime(bendCents, ctx.currentTime, 0.005);
  }

  function mod(valor) {
    if (!ctx) return;
    lfoGanho.gain.setTargetAtTime((valor / 127) * 50, ctx.currentTime, 0.02);
  }

  function knob(indice, valor) {
    if (indice === 0) {
      corte = 200 * (12000 / 200) ** (valor / 127);
      if (ctx) for (const v of vozes) v.filtro.frequency.setTargetAtTime(corte, ctx.currentTime, 0.01);
    } else if (indice === 7 && ctx) {
      mestre.gain.setTargetAtTime(valor / 127, ctx.currentTime, 0.01);
    }
  }

  function nivel() {
    if (!ctx) return 0;
    analisador.getFloatTimeDomainData(amostra);
    let s = 0; for (let i = 0; i < amostra.length; i++) s += amostra[i] * amostra[i];
    return Math.sqrt(s / amostra.length);
  }

  function latencia() {
    if (!ctx) return null;
    return { base: (ctx.baseLatency || 0) * 1000, saida: (ctx.outputLatency || 0) * 1000, taxa: ctx.sampleRate };
  }

  return {
    ligar, teclaOn, teclaOff, pad, bend, mod, knob, nivel, latencia,
    get ligado() { return !!ctx && ctx.state === 'running'; },
    get vozes() { return vozes.filter((v) => !v.soltando).length; },
    get corte() { return corte; },
  };
}
