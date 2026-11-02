// Motor de áudio: mestre, sintetizador nas teclas e (por enquanto) um estalo provisório nos pads.
// criarSom() liga no AudioContext ao vivo; criarMotor(ctx) monta o mesmo motor num contexto dado (OfflineAudioContext).
import { criarSintetizador } from './sintetizador.js';
import { criarBateria } from './bateria.js';
import { criarSampler } from './sampler.js';
import { PARAMETROS } from './timbres.js';

export function criarMotor(ctx) {
  const mestre = ctx.createGain(); mestre.gain.value = 0.7;
  // compressor usado como limitador: limiar alto e razão alta para o ganho automático de compensação ficar pequeno
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -4; compressor.knee.value = 4; compressor.ratio.value = 10; compressor.attack.value = 0.002; compressor.release.value = 0.1;
  // limitador suave de segurança: identidade até 0.7, dobra o que passa disso, nunca sai de ±1
  const limitador = ctx.createWaveShaper();
  { const n = 4096, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)); } limitador.curve = c; limitador.oversample = '2x'; }
  const analisador = ctx.createAnalyser(); analisador.fftSize = 2048;
  mestre.connect(compressor); compressor.connect(limitador); limitador.connect(analisador); analisador.connect(ctx.destination);
  const sintetizador = criarSintetizador(ctx, mestre);
  const bateria = criarBateria(ctx, mestre);
  const sampler = criarSampler(ctx, mestre);
  const pad = (indice, vel, quando = ctx.currentTime) => bateria.bater(indice, vel, quando);
  return { ctx, mestre, compressor, analisador, sintetizador, bateria, sampler, pad };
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
  // com a tela do instrumento aberta e um som carregado, teclas e joystick vão para o sampler
  let noInstrumento = false;
  const alvo = () => (noInstrumento && motor?.sampler.temSom ? motor.sampler : s());
  return {
    ligar, nivel, centroide, latencia,
    teclaOn: (nota, vel) => alvo()?.tocar(nota, vel),
    // solta nos dois: a nota pode ter começado antes de o destino mudar
    teclaOff: (nota) => { s()?.soltar(nota); motor?.sampler.soltar(nota); },
    pad: (indice, vel) => motor?.pad(indice, vel),
    bend: (valor) => alvo()?.bend((valor / 8192) * 200),
    mod: (valor) => alvo()?.mod(valor / 127),
    brilho: (valor) => alvo()?.brilho(valor / 127),
    definirInstrumento: (sim) => {
      if (sim === noInstrumento) return;
      noInstrumento = sim;
      s()?.soltarTudo(); motor?.sampler.soltarTudo();
      // o joystick volta ao centro em quem deixou de receber
      for (const x of [s(), motor?.sampler]) { x?.bend(0); x?.mod(0); x?.brilho(0); }
    },
    get sampler() { return motor?.sampler; },
    knob: (indice, valor) => s()?.definirParametro(PARAMETROS[indice], valor / 127),
    definirTimbre: (i) => s()?.definirTimbre(i) ?? false,
    definirKit: (i) => motor?.bateria.definirKit(i) ?? false,
    get sintetizador() { return s(); },
    get bateria() { return motor?.bateria; },
    get timbre() { return s()?.timbre ?? 0; },
    get ligado() { return !!motor && motor.ctx.state === 'running'; },
    get vozes() { return s()?.vozes ?? 0; },
    get motor() { return motor; },
  };
}
