// Mapa da controladora: de mensagem MIDI para evento de controle. Puro: roda em Node e no navegador.
// Padrão medido em 2026-10-27 na MPK mini 3 do Felipe, programa "MinorPads".

export const PADRAO = Object.freeze({
  nome: 'MinorPads',
  medido: '2026-10-27',
  teclas: { canal: 1, base: 48 },                       // C3–C5 com oct 0
  pads: { canal: 10, bancoA: [45, 47, 48, 50, 52, 53, 55, 57], bancoB: [] },
  knobs: { canal: 1, cc: [70, 71, 72, 73, 74, 75, 76, 77] },
  // eixo Y em "Dual CC" na MPK (gravado por SysEx em 2026-10-28, bytes 0x21=2, 0x22=2, 0x23=1 do programa: o 0x23 é o sentido
  // para cima): cima = CC 1, baixo = CC 2; os dois mandam 0 no centro
  joystick: { x: { tipo: 'pitchBend', canal: 1 }, y: { tipo: 'cc', canal: 1, cc: 1, ccBaixo: 2 } },
});

const clonar = (o) => JSON.parse(JSON.stringify(o));

/**
 * Cria um mapa com estado (janela de oitava, modo aprender).
 * @param {object} [base]     mapa inicial (padrão: PADRAO)
 * @param {object} [armazem]  objeto com getItem/setItem (localStorage) para guardar; opcional
 */
export function criarMapa(base = PADRAO, armazem = null) {
  const CHAVE = 'mpk.mapa';
  let mapa = clonar(base);
  if (armazem) {
    try { const salvo = armazem.getItem(CHAVE); if (salvo) mapa = { ...clonar(base), ...JSON.parse(salvo) }; } catch { /* ignora */ }
  }
  // mapa guardado antes do CC de "baixo" existir: herda o do padrão
  if (mapa.joystick?.y?.tipo === 'cc' && mapa.joystick.y.ccBaixo == null && base.joystick?.y?.ccBaixo != null) mapa.joystick.y.ccBaixo = base.joystick.y.ccBaixo;
  let janelaBase = mapa.teclas.base;
  let aprendendo = null;        // {controle, indice} enquanto espera a próxima mensagem
  const ouvintes = new Set();

  function salvar() {
    if (armazem) { try { armazem.setItem(CHAVE, JSON.stringify(mapa)); } catch { /* ignora */ } }
    for (const f of ouvintes) f(mapa);
  }

  function oitavaDe(nota) {
    // desloca a janela de 25 teclas em múltiplos de 12 até conter a nota
    const topo = () => janelaBase + 24;
    if (nota < janelaBase) janelaBase -= 12 * Math.ceil((janelaBase - nota) / 12);
    else if (nota > topo()) janelaBase += 12 * Math.ceil((nota - topo()) / 12);
    return (janelaBase - mapa.teclas.base) / 12;
  }

  function capturar(m) {
    const { controle, indice } = aprendendo;
    let ok = false;
    if (controle === 'pad' && (m.tipo === 'noteOn')) {
      const banco = aprendendo.banco === 'B' ? 'bancoB' : 'bancoA';
      mapa.pads.canal = m.canal;
      // tira a nota de onde estiver e põe no pad escolhido
      for (const b of ['bancoA', 'bancoB']) mapa.pads[b] = mapa.pads[b].map((n) => (n === m.d1 ? null : n));
      mapa.pads[banco][indice] = m.d1;
      ok = true;
    } else if (controle === 'knob' && m.tipo === 'cc') {
      mapa.knobs.canal = m.canal; mapa.knobs.cc[indice] = m.d1; ok = true;
    } else if (controle === 'joystick' && (m.tipo === 'cc' || m.tipo === 'pitchBend')) {
      const eixo = indice === 'y' || indice === 'yb' ? 'y' : 'x';
      if (m.tipo === 'cc' && eixo === 'y' && indice === 'yb') mapa.joystick.y = { ...mapa.joystick.y, tipo: 'cc', canal: m.canal, ccBaixo: m.d1 };
      else mapa.joystick[eixo] = m.tipo === 'cc' ? { tipo: 'cc', canal: m.canal, cc: m.d1, ...(eixo === 'y' && mapa.joystick.y.ccBaixo != null ? { ccBaixo: mapa.joystick.y.ccBaixo } : {}) } : { tipo: 'pitchBend', canal: m.canal };
      ok = true;
    } else if (controle === 'tecla' && m.tipo === 'noteOn') {
      mapa.teclas.canal = m.canal; ok = true;
    }
    if (!ok) return null;                       // mensagem de outro tipo: continua esperando
    const feito = aprendendo; aprendendo = null; salvar();
    return { ...feito, controle: 'aprendido', alvo: feito.controle, mensagem: m, t: m.t };
  }

  /** Mensagem decodificada → evento de controle, ou null se não interessa. */
  function resolver(m) {
    if (!m || m.tipo === 'sistema') return null;
    if (aprendendo) { const r = capturar(m); if (r) return r; }
    const t = m.t;

    if (m.tipo === 'noteOn' || m.tipo === 'noteOff') {
      const ligado = m.tipo === 'noteOn';
      if (m.canal === mapa.pads.canal) {
        let i = mapa.pads.bancoA.indexOf(m.d1);
        if (i >= 0) return { controle: 'pad', banco: 'A', indice: i, nota: m.d1, velocidade: m.d2, ligado, t };
        i = mapa.pads.bancoB.indexOf(m.d1);
        if (i >= 0) return { controle: 'pad', banco: 'B', indice: i, nota: m.d1, velocidade: m.d2, ligado, t };
        if (ligado && mapa.pads.bancoB.filter((n) => n != null).length < 8) {
          // banco B ainda não medido: registra na ordem em que aparece
          i = mapa.pads.bancoB.findIndex((n) => n == null);
          if (i < 0) i = mapa.pads.bancoB.length;
          mapa.pads.bancoB[i] = m.d1; salvar();
          return { controle: 'pad', banco: 'B', indice: i, nota: m.d1, velocidade: m.d2, ligado, novo: true, t };
        }
      }
      if (m.canal === mapa.teclas.canal || m.canal === mapa.pads.canal) {
        const oitava = oitavaDe(m.d1);
        return { controle: 'tecla', nota: m.d1, velocidade: m.d2, ligado, oitava, base: janelaBase, t };
      }
      return { controle: 'nota', canal: m.canal, nota: m.d1, velocidade: m.d2, ligado, t };
    }

    if (m.tipo === 'cc') {
      const jy = mapa.joystick.y;
      if (jy.tipo === 'cc' && m.canal === jy.canal && m.d1 === jy.cc) return { controle: 'joystick', eixo: 'y', sentido: 'cima', valor: m.d2, t };
      if (jy.tipo === 'cc' && m.canal === jy.canal && jy.ccBaixo != null && m.d1 === jy.ccBaixo) return { controle: 'joystick', eixo: 'y', sentido: 'baixo', valor: m.d2, t };
      if (m.canal === mapa.knobs.canal) {
        const i = mapa.knobs.cc.indexOf(m.d1);
        if (i >= 0) return { controle: 'knob', indice: i, valor: m.d2, t };
      }
      return { controle: 'cc', canal: m.canal, cc: m.d1, valor: m.d2, t };
    }

    if (m.tipo === 'pitchBend') {
      const jx = mapa.joystick.x;
      if (jx.tipo === 'pitchBend' && m.canal === jx.canal) return { controle: 'joystick', eixo: 'x', valor: m.bend, t };
      return { controle: 'bend', canal: m.canal, valor: m.bend, t };
    }

    if (m.tipo === 'program') return { controle: 'program', canal: m.canal, valor: m.d1, t };
    return { controle: m.tipo, canal: m.canal, d1: m.d1, d2: m.d2, t };
  }

  /** Reconhece o programa pelas notas dos pads do banco A. */
  function programa() {
    const a = mapa.pads.bancoA.join(',');
    if (a === PADRAO.pads.bancoA.join(',')) return PADRAO.nome;
    if (a === '36,37,38,39,40,41,42,43') return 'MPC';
    return mapa.nome && mapa.nome !== PADRAO.nome ? mapa.nome : 'outro';
  }

  return {
    get mapa() { return mapa; },
    get base() { return janelaBase; },
    get aprendendo() { return aprendendo; },
    resolver,
    programa,
    aprender(controle, indice, banco) { aprendendo = { controle, indice, banco }; },
    cancelarAprender() { aprendendo = null; },
    fixarBancoB(notas) { mapa.pads.bancoB = notas.slice(0, 8); salvar(); },
    exportar() { return JSON.stringify(mapa, null, 2); },
    carregar(json) { mapa = { ...clonar(PADRAO), ...JSON.parse(json) }; janelaBase = mapa.teclas.base; salvar(); },
    restaurar() { mapa = clonar(PADRAO); janelaBase = mapa.teclas.base; salvar(); },
    aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
  };
}
