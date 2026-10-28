// Motor de áudio: mestre, sintetizador nas teclas e (por enquanto) um estalo provisório nos pads.
// criarSom() liga no AudioContext ao vivo; criarMotor(ctx) monta o mesmo motor num contexto dado (OfflineAudioContext).
import { criarSintetizador } from './sintetizador.js';
import { PARAMETROS } from './timbres.js';

export function criarMotor(ctx) {
  const mestre = ctx.createGain(); mestre.gain.value = 0.8;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12; compressor.ratio.value = 4; compressor.attack.value = 0.003; compressor.release.value = 0.1;
  const analisador = ctx.createAnalyser(); analisador.fftSize = 2048;
  mestre.connect(compressor); compressor.connect(analisador); analisador.connect(ctx.destination);
  const sintetizador = criarSintetizador(ctx, mestre);

  const n = Math.floor(ctx.sampleRate * 0.06);
  const ruidoBuffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = ruidoBuffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

  function pad(indice, vel, quando = ctx.currentTime) {
    const vol = (vel / 127) ** 2;
    const ruido = ctx.createBufferSource(); ruido.buffer = ruidoBuffer;
    const gr = ctx.createGain();
    gr.gain.setValueAtTime(vol * 0.5, quando); gr.gain.exponentialRampToValueAtTime(0.0001, quando + 0.06);
    ruido.connect(gr); gr.connect(mestre); ruido.start(quando); ruido.stop(quando + 0.07);
    const seno = ctx.createOscillator(); seno.type = 'sine';
    seno.frequency.setValueAtTime(150 + indice * 20, quando); seno.frequency.exponentialRampToValueAtTime(50, quando + 0.12);
    const gs = ctx.createGain();
    gs.gain.setValueAtTime(vol * 0.9, quando); gs.gain.exponentialRampToValueAtTime(0.0001, quando + 0.12);
    seno.connect(gs); gs.connect(mestre); seno.start(quando); seno.stop(quando + 0.13);
    ruido.onended = () => { ruido.disconnect(); gr.disconnect(); };
    seno.onended = () => { seno.disconnect(); gs.disconnect(); };
  }

  return { ctx, mestre, compressor, analisador, sintetizador, pad };
}

export function criarSom() {
  let motor = null;
  const amostra = new Float32Array(2048);
  const espectro = new Float32Array(1024);

  function ligar() {
    if (motor) return motor.ctx;
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    motor = criarMotor(ctx);
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }

  function nivel() {
    if (!motor) return 0;
    motor.analisador.getFloatTimeDomainData(amostra);
    let s = 0; for (let i = 0; i < amostra.length; i++) s += amostra[i] * amostra[i];
    return Math.sqrt(s / amostra.length);
  }

  /** Centroide espectral em Hz (para testes): onde está o "peso" do espectro. */
  function centroide() {
    if (!motor) return 0;
    motor.analisador.getFloatFrequencyData(espectro);
    const passo = motor.ctx.sampleRate / motor.analisador.fftSize;
    let soma = 0, peso = 0;
    for (let i = 1; i < espectro.length; i++) { const mag = 10 ** (espectro[i] / 20); soma += mag * i * passo; peso += mag; }
    return peso > 0 ? soma / peso : 0;
  }

  function latencia() {
    if (!motor) return null;
    const c = motor.ctx;
    return { base: (c.baseLatency || 0) * 1000, saida: (c.outputLatency || 0) * 1000, taxa: c.sampleRate };
  }

  const s = () => motor?.sintetizador;
  return {
    ligar, nivel, centroide, latencia,
    teclaOn: (nota, vel) => s()?.tocar(nota, vel),
    teclaOff: (nota) => s()?.soltar(nota),
    pad: (indice, vel) => motor?.pad(indice, vel),
    bend: (valor) => s()?.bend((valor / 8192) * 200),
    mod: (valor) => s()?.mod(valor / 127),
    knob: (indice, valor) => s()?.definirParametro(PARAMETROS[indice], valor / 127),
    definirTimbre: (i) => s()?.definirTimbre(i) ?? false,
    get sintetizador() { return s(); },
    get timbre() { return s()?.timbre ?? 0; },
    get ligado() { return !!motor && motor.ctx.state === 'running'; },
    get vozes() { return s()?.vozes ?? 0; },
    get motor() { return motor; },
  };
}
