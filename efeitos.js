// Cadeia de efeitos do instrumento: chorus → flanger → EQ → tape → comp → wide, com envios para delay e reverb.
const respostaReverb = (ctx, seg) => {
  const n = Math.floor(seg * ctx.sampleRate), canais = Math.min(2, ctx.destination.channelCount);
  const b = ctx.createBuffer(canais, n, ctx.sampleRate);
  let x = 12345;     // ruído com semente fixa: a mesma resposta em toda medição
  for (let c = 0; c < canais; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) { x = (x * 1664525 + 1013904223) >>> 0; d[i] = ((x / 2147483648) - 1) * Math.exp((-6.9 * i) / n); }
  }
  return b;
};
const curvaTape = (() => { const n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = Math.tanh(1.6 * ((i / (n - 1)) * 2 - 1)) / Math.tanh(1.6); return c; })();

export function criarEfeitos(ctx, saida) {
  const g = (v = 1) => { const x = ctx.createGain(); x.gain.value = v; return x; };
  const liso = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.015);
  const lfo = (hz) => { const o = ctx.createOscillator(); o.frequency.value = hz; o.start(); return o; };
  const entrada = g();

  // chorus: dois atrasos curtos oscilando
  const chSeco = g(), chMolhado = g(0), chSaida = g();
  const chLfo = lfo(0.8), chProf = g(0.002);
  chLfo.connect(chProf);
  for (const [base, inv] of [[0.018, 1], [0.027, -1]]) {
    const d = ctx.createDelay(0.1); d.delayTime.value = base;
    const pr = g(inv); chProf.connect(pr); pr.connect(d.delayTime);
    entrada.connect(d); d.connect(chMolhado);
  }
  entrada.connect(chSeco); chSeco.connect(chSaida); chMolhado.connect(chSaida);

  // flanger: atraso muito curto com volta
  const flSeco = g(), flMolhado = g(0), flSaida = g();
  const flD = ctx.createDelay(0.05); flD.delayTime.value = 0.004;
  const flVolta = g(0.45), flLfo = lfo(0.3), flProf = g(0.003);
  flLfo.connect(flProf); flProf.connect(flD.delayTime);
  chSaida.connect(flSeco); chSaida.connect(flD); flD.connect(flVolta); flVolta.connect(flD); flD.connect(flMolhado);
  flSeco.connect(flSaida); flMolhado.connect(flSaida);

  // EQ de três faixas
  const grave = ctx.createBiquadFilter(), medio = ctx.createBiquadFilter(), agudo = ctx.createBiquadFilter();
  grave.type = 'lowshelf'; grave.frequency.value = 220;
  medio.type = 'peaking'; medio.frequency.value = 1200; medio.Q.value = 0.8;
  agudo.type = 'highshelf'; agudo.frequency.value = 5000;
  flSaida.connect(grave); grave.connect(medio); medio.connect(agudo);

  // tape: oscilação lenta, saturação e menos agudos
  const tpSeco = g(), tpMolhado = g(0), tpSaida = g();
  const tpD = ctx.createDelay(0.05); tpD.delayTime.value = 0.012;
  const wow = lfo(0.7), flutter = lfo(6.3), wowP = g(0.0016), flutP = g(0.00025);
  wow.connect(wowP); wowP.connect(tpD.delayTime); flutter.connect(flutP); flutP.connect(tpD.delayTime);
  const tpSat = ctx.createWaveShaper(); tpSat.curve = curvaTape;
  const tpFiltro = ctx.createBiquadFilter(); tpFiltro.type = 'lowpass'; tpFiltro.frequency.value = 8500;
  agudo.connect(tpSeco); agudo.connect(tpD); tpD.connect(tpSat); tpSat.connect(tpFiltro); tpFiltro.connect(tpMolhado);
  tpSeco.connect(tpSaida); tpMolhado.connect(tpSaida);

  // comp
  const cSeco = g(), cMolhado = g(0), cSaida = g(), comp = ctx.createDynamicsCompressor();
  comp.knee.value = 6; comp.attack.value = 0.005; comp.release.value = 0.12;
  tpSaida.connect(cSeco); tpSaida.connect(comp); comp.connect(cMolhado);
  cSeco.connect(cSaida); cMolhado.connect(cSaida);

  // wide: meio e lados, em estéreo explícito
  const pre = g(); pre.channelCount = 2; pre.channelCountMode = 'explicit'; pre.channelInterpretation = 'speakers';
  const sep = ctx.createChannelSplitter(2), junta = ctx.createChannelMerger(2);
  const ll = g(1), lr = g(0), rl = g(0), rr = g(1);
  cSaida.connect(pre); pre.connect(sep);
  sep.connect(ll, 0); sep.connect(rl, 0); sep.connect(lr, 1); sep.connect(rr, 1);
  ll.connect(junta, 0, 0); lr.connect(junta, 0, 0); rl.connect(junta, 0, 1); rr.connect(junta, 0, 1);
  junta.connect(saida);
  const largura = (w) => { const a = (1 + w) / 2, b = (1 - w) / 2; liso(ll.gain, a); liso(rr.gain, a); liso(lr.gain, b); liso(rl.gain, b); };

  // envios
  const envDelay = g(0), linha = ctx.createDelay(1.5), escuro = ctx.createBiquadFilter(), volta = g(0.38);
  linha.delayTime.value = 0.32; escuro.type = 'lowpass'; escuro.frequency.value = 2600;
  entrada.connect(envDelay); envDelay.connect(linha); linha.connect(escuro); escuro.connect(volta); volta.connect(linha); escuro.connect(saida);
  const envReverb = g(0), conv = ctx.createConvolver(), revFiltro = ctx.createBiquadFilter();
  revFiltro.type = 'lowpass'; revFiltro.frequency.value = 9000; conv.buffer = respostaReverb(ctx, 2.4);
  entrada.connect(envReverb); envReverb.connect(conv); conv.connect(revFiltro); revFiltro.connect(saida);

  let sala = 2.4, timerSala = null, delayV = 0, reverbV = 0, fx = null, ativoFx = true;
  const ligado = (n) => ativoFx && fx && fx[n].on;

  function aplicarFx() {
    if (!fx) return;
    liso(envDelay.gain, ligado('delay') ? delayV : 0);
    liso(envReverb.gain, ligado('reverb') ? reverbV : 0);
    linha.delayTime.setTargetAtTime(fx.delay.tempo, ctx.currentTime, 0.05);
    liso(volta.gain, fx.delay.volta);
    revFiltro.frequency.setTargetAtTime(1000 * 16 ** fx.reverb.agudos, ctx.currentTime, 0.02);
    if (Math.abs(fx.reverb.sala - sala) > 0.01) {
      sala = fx.reverb.sala;
      clearTimeout(timerSala);
      timerSala = setTimeout(() => { conv.buffer = respostaReverb(ctx, sala); }, 150);
    }
    liso(chLfo.frequency, fx.chorus.taxa); liso(chProf.gain, fx.chorus.fundo * 0.006);
    liso(chMolhado.gain, ligado('chorus') ? fx.chorus.mix : 0);
    liso(chSeco.gain, ligado('chorus') ? 1 - fx.chorus.mix * 0.5 : 1);
    liso(flLfo.frequency, fx.flanger.taxa); liso(flVolta.gain, fx.flanger.volta);
    liso(flMolhado.gain, ligado('flanger') ? fx.flanger.mix : 0);
    comp.threshold.setTargetAtTime(fx.comp.limiar, ctx.currentTime, 0.02);
    comp.ratio.setTargetAtTime(fx.comp.razao, ctx.currentTime, 0.02);
    liso(cMolhado.gain, ligado('comp') ? 1 : 0);
    liso(cSeco.gain, ligado('comp') ? 0 : 1);
    largura(ligado('wide') ? fx.wide.largura : 1);
  }

  return {
    entrada,
    definirDelay(v) { delayV = v; aplicarFx(); },
    definirReverb(v) { reverbV = v; aplicarFx(); },
    definirFx(o) { fx = o; aplicarFx(); },
    definirBypass(sim) { ativoFx = !sim; aplicarFx(); },
    definirEq(o) { liso(grave.gain, o.grave); liso(medio.gain, o.medio); liso(agudo.gain, o.agudo); },
    definirTape(sim) { liso(tpMolhado.gain, sim ? 1 : 0); liso(tpSeco.gain, sim ? 0 : 1); },
    /** Sem rampa: importa para o que é renderizado logo depois de configurar. */
    fixar() {
      for (const [p, v] of [[envDelay.gain, ligado('delay') ? delayV : 0], [envReverb.gain, ligado('reverb') ? reverbV : 0]]) p.value = v;
    },
  };
}
