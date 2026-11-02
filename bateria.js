// Motor de percussão: sintetiza as peças de kits.js. Funciona em AudioContext e em OfflineAudioContext.
import { KITS, METAL_808, METAL_909 } from './kits.js';

const MIN = 0.0001;
// compensação de nível por tipo: as peças metálicas e de ruído saem muito mais baixas dos filtros
const COMPENSACAO = { friccao: 4, bumbo: 1, tom: 1, caixa: 14, palmas: 9, chimbal: 30, prato: 6, ride: 6, crash: 6, cowbell: 7, membrana: 1, metal: 2.5, chocalho: 4.5, raspador: 4.5 };

export function criarBateria(ctx, destino, kits = KITS) {
  let kitAtual = 0;
  const ajustes = kits.map((k) => k.pecas.map(() => ({ afinacao: 0, decaimento: 1, tom: 0.5, nivel: 1 })));
  const ajustesKit = kits.map(() => ({ afinacao: 0, decaimento: 1, tom: 0.5, nivel: 1 }));
  const grupos = new Map();              // nome do grupo → vozes ativas (para choke)
  let ativas = 0;

  // ruído branco de 1 s, criado uma vez
  const n = Math.floor(ctx.sampleRate * 1);
  const ruidoBuffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = ruidoBuffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

  const saida = ctx.createGain(); saida.gain.value = 0.45; saida.connect(destino);
  // saturação leve compartilhada (bumbo e tom passam por ela)
  const sat = ctx.createWaveShaper();
  { const c = new Float32Array(1024), drive = 4, norm = Math.tanh(drive); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; c[i] = Math.tanh(x * drive) / norm; } sat.curve = c; sat.oversample = '2x'; }
  sat.connect(saida);

  const ruido = (quando, dur) => { const s = ctx.createBufferSource(); s.buffer = ruidoBuffer; s.loop = true; s.start(quando); s.stop(quando + dur + 0.05); return s; };
  const osc = (tipo, freq, quando, dur) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = freq; o.start(quando); o.stop(quando + dur + 0.05); return o; };
  const filtro = (tipo, freq, q = 1) => { const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; return f; };
  const decai = (g, nivel, quando, tempo) => { g.gain.setValueAtTime(Math.max(nivel, MIN), quando); g.gain.setTargetAtTime(MIN, quando, Math.max(0.002, tempo) / 4); };

  function registrar(voz, grupo, fim) {
    ativas++;
    voz.fontes[0].onended = () => { ativas--; for (const f of voz.fontes) f.disconnect(); for (const x of voz.nos) x.disconnect(); if (grupo) { const g = grupos.get(grupo); if (g) { const i = g.indexOf(voz); if (i >= 0) g.splice(i, 1); } } };
    if (grupo) { if (!grupos.has(grupo)) grupos.set(grupo, []); grupos.get(grupo).push(voz); }
    void fim;
  }

  function calar(grupo, quando) {
    const g = grupos.get(grupo); if (!g) return;
    for (const voz of g) { voz.ganho.gain.cancelScheduledValues(quando); voz.ganho.gain.setValueAtTime(voz.ganho.gain.value, quando); voz.ganho.gain.setTargetAtTime(MIN, quando, 0.003); for (const f of voz.fontes) { try { f.stop(quando + 0.03); } catch { /* já parou */ } } }
    g.length = 0;
  }

  function bater(indice, vel, quando = ctx.currentTime) {
    const kit = kits[kitAtual], p = kit.pecas[indice]; if (!p) return;
    const ap = ajustes[kitAtual][indice], ak = ajustesKit[kitAtual];
    // ajustes da peça e do kit somados
    const aj = { afinacao: ap.afinacao + ak.afinacao, decaimento: ap.decaimento * ak.decaimento, tom: Math.min(1, Math.max(0, ap.tom + ak.tom - 0.5)), nivel: ap.nivel * ak.nivel };
    const velN = Math.min(1, Math.max(0, vel / 127));
    const amp = velN * velN * p.nivel * aj.nivel * (COMPENSACAO[p.tipo] || 1);
    const afin = 2 ** (aj.afinacao / 12);
    const dec = (x) => x * aj.decaimento;
    const metalDe = kits[kitAtual].nome === '909' ? METAL_909 : METAL_808;
    if (p.choke && p.grupo) calar(p.grupo, quando);

    const ganho = ctx.createGain();
    const fontes = [], nos = [ganho];
    let destinoPeca = saida, dur = 0.5;

    switch (p.tipo) {
      case 'bumbo': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const o = osc('sine', p.freqIni * afin, quando, dur);
        o.frequency.setValueAtTime(p.freqIni * afin, quando);
        o.frequency.exponentialRampToValueAtTime(p.freqFim * afin, quando + p.queda);
        o.connect(ganho); fontes.push(o);
        decai(ganho, amp, quando, dec(p.decaimento));
        // clique: ruído filtrado curtíssimo, mais forte com a velocidade
        const r = ruido(quando, 0.02), fc = p.cliqueHp ? filtro('highpass', p.cliqueHp * (0.5 + aj.tom), 0.7) : filtro('bandpass', 3000 * (0.5 + aj.tom), 1), gc = ctx.createGain();
        decai(gc, amp * p.clique * velN, quando, p.cliqueHp ? 0.004 : 0.005);
        r.connect(fc); fc.connect(gc); gc.connect(saida); fontes.push(r); nos.push(fc, gc);
        destinoPeca = p.saturacao ? sat : saida;
        break;
      }
      case 'tom': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const o = osc('sine', p.freqIni * afin, quando, dur);
        o.frequency.setValueAtTime(p.freqIni * afin, quando);
        o.frequency.exponentialRampToValueAtTime(p.freqFim * afin, quando + p.queda);
        o.connect(ganho); fontes.push(o);
        const r = ruido(quando, 0.05), fr = filtro('lowpass', 1500, 0.7), gr = ctx.createGain();
        decai(gr, amp * 0.15, quando, 0.03);
        r.connect(fr); fr.connect(gr); gr.connect(saida); fontes.push(r); nos.push(fr, gr);
        decai(ganho, amp, quando, dec(p.decaimento));
        destinoPeca = sat;
        break;
      }
      case 'caixa': {
        dur = Math.max(dec(p.decTons), dec(p.decRuido)) * 2 + 0.1;
        for (const f of p.tons) { const o = osc('triangle', f * afin, quando, dur), g = ctx.createGain(); decai(g, amp * 0.25 * (1 - p.mixRuido), quando, dec(p.decTons)); o.connect(g); g.connect(ganho); fontes.push(o); nos.push(g); }
        const r = ruido(quando, dur), fr = filtro('highpass', p.ruidoHp * (0.5 + aj.tom), 0.7), fl = filtro('lowpass', 7000, 0.7), gr = ctx.createGain();
        decai(gr, amp * p.mixRuido * 0.25, quando, dec(p.decRuido));
        r.connect(fr); fr.connect(fl); fl.connect(gr); gr.connect(ganho); fontes.push(r); nos.push(fr, fl, gr);
        ganho.gain.value = 1;
        break;
      }
      case 'palmas': {
        dur = p.rajadas * p.espaco + dec(p.cauda) * 3 + 0.1;
        const r = ruido(quando, dur), fb = filtro('bandpass', p.freq * (0.6 + 0.8 * aj.tom), p.q);
        r.connect(fb); fb.connect(ganho); fontes.push(r); nos.push(fb);
        ganho.gain.setValueAtTime(MIN, quando);
        for (let k = 0; k < p.rajadas; k++) { const t = quando + k * p.espaco; ganho.gain.setValueAtTime(amp, t); ganho.gain.setTargetAtTime(MIN, t, p.decRajada / 3); }
        const tc = quando + p.rajadas * p.espaco; ganho.gain.setValueAtTime(amp * 0.8, tc); ganho.gain.setTargetAtTime(MIN, tc, dec(p.cauda) / 4);
        break;
      }
      case 'chimbal': case 'prato': case 'ride': case 'crash': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const metal = ctx.createGain(); metal.gain.value = 1 / 6; nos.push(metal);
        for (const f of metalDe) { const o = osc('square', f * afin * (p.tipo === 'chimbal' ? 1 : 0.8), quando, dur); o.connect(metal); fontes.push(o); }
        const fb = filtro('bandpass', (p.bp || 10000) * (0.6 + 0.8 * aj.tom), p.tipo === 'chimbal' ? 1 : 0.5);
        const fh = filtro('highpass', p.tipo === 'chimbal' ? 7000 : 4000, 0.7);
        metal.connect(fb); fb.connect(fh); fh.connect(ganho); nos.push(fb, fh);
        // ruído: sempre nos pratos, e no chimbal quando a receita pede (909)
        const mixRuido = p.tipo === 'chimbal' ? (p.ruido || 0) : (p.tipo === 'crash' ? 0.9 : 0.5);
        if (mixRuido > 0) {
          const r = ruido(quando, dur), fr = filtro('highpass', p.tipo === 'chimbal' ? 8000 : (p.tipo === 'crash' ? 4000 : 6000), 0.7), gr = ctx.createGain();
          decai(gr, amp * mixRuido / (COMPENSACAO[p.tipo] || 1) * (p.tipo === 'chimbal' ? 5 : 4), quando, dec(p.decaimento) * (p.tipo === 'chimbal' ? 0.8 : 1));
          r.connect(fr); fr.connect(gr); gr.connect(saida); fontes.push(r); nos.push(fr, gr);
        }
        if (p.tipo === 'ride' && p.ping) {
          const o = osc('sine', p.ping * afin, quando, dur), g = ctx.createGain();
          decai(g, amp / (COMPENSACAO.ride || 1) * 0.35, quando, Math.min(0.6, dec(p.decaimento)));
          o.connect(g); g.connect(saida); fontes.push(o); nos.push(g);
        }
        decai(ganho, amp, quando, dec(p.decaimento));
        break;
      }
      // membrana genérica (zabumba, pandeiro, tambora, surdo…): seno com queda + modo da pele + ruído grave + clique
      case 'membrana': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const o = osc('sine', p.freqIni * afin, quando, dur);
        o.frequency.setValueAtTime(p.freqIni * afin, quando);
        o.frequency.exponentialRampToValueAtTime(p.freqFim * afin, quando + p.queda);
        o.connect(ganho); fontes.push(o);
        const o2 = osc('sine', p.freqIni * 1.5 * afin, quando, dur), g2 = ctx.createGain();
        o2.frequency.setValueAtTime(p.freqIni * 1.5 * afin, quando);
        o2.frequency.exponentialRampToValueAtTime(p.freqFim * 1.5 * afin, quando + p.queda);
        decai(g2, 0.3, quando, dec(p.decaimento) / 3);
        o2.connect(g2); g2.connect(ganho); fontes.push(o2); nos.push(g2);
        decai(ganho, amp, quando, dec(p.decaimento));
        if (p.pele) {
          const r = ruido(quando, 0.08), fr = filtro('lowpass', 1200 * (0.5 + aj.tom), 0.7), gr = ctx.createGain();
          decai(gr, amp * p.pele, quando, 0.05);
          r.connect(fr); fr.connect(gr); gr.connect(saida); fontes.push(r); nos.push(fr, gr);
        }
        if (p.clique) {
          const r = ruido(quando, 0.02), fc = p.cliqueHp ? filtro('highpass', p.cliqueHp * (0.5 + aj.tom), 0.7) : filtro('bandpass', 3000 * (0.5 + aj.tom), 1), gc = ctx.createGain();
          decai(gc, amp * p.clique * velN, quando, p.cliqueHp ? 0.004 : 0.005);
          r.connect(fc); fc.connect(gc); gc.connect(saida); fontes.push(r); nos.push(fc, gc);
        }
        destinoPeca = p.saturacao ? sat : saida;
        break;
      }
      // metal (triângulo, agogô, campana): parciais inarmônicas, as altas caindo mais rápido, filtro de brilho
      case 'metal': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const mix = ctx.createGain(); mix.gain.value = 1; nos.push(mix);
        p.parciais.forEach((razao, k) => {
          const o = osc('sine', p.freq * razao * afin, quando, dur), g = ctx.createGain();
          decai(g, 1 / (k + 1), quando, dec(p.decaimento) / (1 + 0.4 * k));
          o.connect(g); g.connect(mix); fontes.push(o); nos.push(g);
        });
        const fb = filtro('bandpass', (p.brilho || 4000) * (0.6 + 0.8 * aj.tom), 0.8);
        mix.connect(fb); fb.connect(ganho); nos.push(fb);
        const r = ruido(quando, 0.01), fr = filtro('highpass', 5000, 0.7), gr = ctx.createGain();
        decai(gr, amp * 0.15, quando, 0.003);
        r.connect(fr); fr.connect(gr); gr.connect(saida); fontes.push(r); nos.push(fr, gr);
        ganho.gain.value = amp;
        break;
      }
      // chocalho (ganzá, platinelas, maracón): ruído em banda com ataque e, se pedido, segunda batida mais fraca
      case 'chocalho': {
        const duplo = p.duplo || 0, ataque = Math.max(0.001, p.ataque || 0.002);
        dur = duplo + dec(p.decaimento) * 2 + 0.1;
        const r = ruido(quando, dur), fb = filtro('bandpass', p.bp * (0.6 + 0.8 * aj.tom), p.q || 1);
        r.connect(fb); fb.connect(ganho); fontes.push(r); nos.push(fb);
        ganho.gain.setValueAtTime(MIN, quando);
        ganho.gain.linearRampToValueAtTime(amp, quando + ataque);
        ganho.gain.setTargetAtTime(MIN, quando + ataque, dec(p.decaimento) / 4);
        if (duplo) {
          const t2 = quando + duplo;
          ganho.gain.setTargetAtTime(amp * 0.6, t2, 0.004);
          ganho.gain.setTargetAtTime(MIN, t2 + 0.012, dec(p.decaimento) / 4);
        }
        break;
      }
      // fricção (cuíca): tom de vareta que sobe e volta, passando por uma ressonância da pele
      case 'friccao': {
        dur = dec(p.decaimento) * 1.6 + 0.12;
        const o = osc('sawtooth', p.freqIni * afin, quando, dur), fb = filtro('bandpass', p.bp * (0.6 + 0.8 * aj.tom), p.q || 4);
        o.frequency.setValueAtTime(p.freqIni * afin, quando);
        o.frequency.exponentialRampToValueAtTime(p.freqFim * afin, quando + p.queda);
        o.frequency.exponentialRampToValueAtTime(p.freqIni * 0.8 * afin, quando + dur);
        o.connect(fb); fb.connect(ganho); fontes.push(o); nos.push(fb);
        ganho.gain.setValueAtTime(MIN, quando);
        ganho.gain.linearRampToValueAtTime(amp, quando + 0.015);
        ganho.gain.setTargetAtTime(MIN, quando + p.queda, dec(p.decaimento) / 3);
        break;
      }
      // raspador (guacharaca): ruído em banda que pulsa a cada dente; a afinação muda a velocidade da raspada
      case 'raspador': {
        const total = dec(p.duracao) / afin, passo = total / p.dentes;
        dur = total + 0.1;
        const r = ruido(quando, dur), fb = filtro('bandpass', p.bp * (0.6 + 0.8 * aj.tom), p.q || 2);
        r.connect(fb); fb.connect(ganho); fontes.push(r); nos.push(fb);
        ganho.gain.setValueAtTime(MIN, quando);
        for (let k = 0; k < p.dentes; k++) {
          const t = quando + k * passo, forca = amp * (0.65 + 0.35 * (k + 1) / p.dentes);
          ganho.gain.linearRampToValueAtTime(forca, t + passo * 0.25);
          ganho.gain.linearRampToValueAtTime(MIN, t + passo * 0.95);
        }
        break;
      }
      case 'cowbell': {
        dur = dec(p.decaimento) * 2 + 0.1;
        const mix = ctx.createGain(); mix.gain.value = 0.5; nos.push(mix);
        for (const f of p.freqs) { const o = osc('square', f * afin, quando, dur); o.connect(mix); fontes.push(o); }
        const fb = filtro('bandpass', p.bp * afin * (0.7 + 0.6 * aj.tom), p.q);
        mix.connect(fb); fb.connect(ganho); nos.push(fb);
        ganho.gain.setValueAtTime(amp, quando);
        ganho.gain.setTargetAtTime(amp * 0.35, quando + 0.004, 0.012);
        ganho.gain.setTargetAtTime(MIN, quando + 0.05, dec(p.decaimento) / 4);
        break;
      }
      default: return;
    }
    ganho.connect(destinoPeca);
    const voz = { fontes, nos, ganho };
    registrar(voz, p.grupo, quando + dur);
    return voz;
  }

  function ajustar(indice, mudancas, kit = kitAtual) { Object.assign(ajustes[kit][indice], mudancas); return ajustes[kit][indice]; }
  function ajustarKit(mudancas, kit = kitAtual) { Object.assign(ajustesKit[kit], mudancas); return ajustesKit[kit]; }

  return {
    bater, ajustar, ajustarKit,
    get ajustesKit() { return ajustesKit[kitAtual]; },
    get todosAjustes() { return ajustes; }, get todosAjustesKit() { return ajustesKit; },
    definirKit(i) { if (i < 0 || i >= kits.length || i === kitAtual) return false; kitAtual = i; return true; },
    get kit() { return kitAtual; }, get kits() { return kits; }, get pecas() { return kits[kitAtual].pecas; },
    get ajustes() { return ajustes[kitAtual]; }, get ativas() { return ativas; },
  };
}
