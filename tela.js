// Controladora clicável: teclas, pads, knobs, joystick e botões da tela funcionam com o mouse (ou o toque), sem a MPK.
// Tudo entra pelo mesmo caminho da porta real (midi.injetar): a tela, o som e o visor reagem como se fosse a MPK.
// Os botões locais da MPK não mandam MIDI nem podem ser mudados daqui: valem para o que se toca na tela.
const CANAL = (c) => (c - 1) & 0x0f;

export function ligarTela({ $, midi, mapa, deducao, estado, marcar, escolherTimbre, TIMBRES, construirTeclado, lerKnob }) {
  const tela = {
    arp: false, repeat: false, full: false,
    modoPad: 'nota',           // 'nota', 'cc' (escolhe o kit) ou 'pc' (escolhe o timbre)
    acorde: [], passoArp: 0, tocandoArp: null, proximoArp: 0,
    padsPresos: new Map(), proximoRepeat: 0, taps: [],
  };

  const aprendendo = () => document.body.classList.contains('aprendendo');
  // o primeiro toque na tela também liga o som: é um gesto do usuário, que o navegador exige
  const garantirSom = () => { if (!$('bt-som').classList.contains('ligado')) $('bt-som').click(); };
  // a oitava da tela não muda porque uma nota chegou: quem manda nela são os botões OCT
  const enviar = (bytes) => { const o = deducao.estado.oitava; midi.injetar(bytes); deducao.estado.oitava = o; };
  const vel = (e, el) => {
    if (tela.full) return 127;
    const r = el.getBoundingClientRect(); return Math.round(50 + 77 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));   // mais perto da borda de baixo, mais forte
  };

  /* ---------- teclas ---------- */
  const canalTecla = () => CANAL(mapa.mapa.teclas.canal);
  const ligaNota = (n, v) => enviar([0x90 | canalTecla(), n, v]);
  const soltaNota = (n) => enviar([0x80 | canalTecla(), n, 0]);
  let notaPresa = null, teclaPresa = false;
  const notaDe = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-nota]'); };
  const teclado = document.querySelector('.teclado');
  teclado.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-nota]'); if (!el || aprendendo() || e.button !== 0) return;
    garantirSom(); e.preventDefault();
    const n = +el.dataset.nota;
    if (tela.arp) {   // ARP ligado: cada clique entra ou sai do acorde, que fica tocando sozinho
      const i = tela.acorde.indexOf(n); if (i >= 0) tela.acorde.splice(i, 1); else { tela.acorde.push(n); tela.acorde.sort((a, b) => a - b); }
      el.classList.toggle('noArp', i < 0); marcar(); return;
    }
    teclaPresa = true; notaPresa = n; ligaNota(n, vel(e, el));
  });
  // arrastar por cima das teclas toca as notas seguintes (glissando)
  window.addEventListener('pointermove', (e) => {
    if (!teclaPresa) return;
    const el = notaDe(e.clientX, e.clientY); if (!el) return;
    const n = +el.dataset.nota; if (n === notaPresa) return;
    soltaNota(notaPresa); notaPresa = n; ligaNota(n, vel(e, el));
  });

  /* ---------- pads ---------- */
  const canalPad = () => CANAL(mapa.mapa.pads.canal);
  const notaDoPad = (i) => mapa.mapa.pads['banco' + deducao.estado.banco][i] ?? mapa.mapa.pads.bancoA[i];
  const dispararPad = (i, v) => {
    if (tela.modoPad === 'cc') { enviar([0xB0 | canalPad(), 20 + i, 127]); return; }
    if (tela.modoPad === 'pc') { enviar([0xC0 | canalPad(), i]); return; }
    const banco = deducao.estado.banco; enviar([0x90 | canalPad(), notaDoPad(i), v]); deducao.estado.banco = banco;
  };
  $('pads').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.pad'); if (!el || aprendendo() || e.button !== 0) return;
    garantirSom(); e.preventDefault();
    const i = +el.dataset.indice, v = vel(e, el);
    dispararPad(i, v); tela.padsPresos.set(i, v); tela.proximoRepeat = performance.now() + 60000 / deducao.estado.bpm / 4;
  });

  /* ---------- soltar: tecla, pad, knob, joystick ---------- */
  function soltarTudoDaTela() {
    if (teclaPresa) { soltaNota(notaPresa); teclaPresa = false; notaPresa = null; }
    for (const i of tela.padsPresos.keys()) if (tela.modoPad === 'nota') enviar([0x80 | canalPad(), notaDoPad(i), 0]);
    tela.padsPresos.clear();
    knobAtivo = null;
    if (joyAtivo) { joyAtivo = false; moverJoy(0, 0); }
  }
  window.addEventListener('pointerup', soltarTudoDaTela);
  window.addEventListener('pointercancel', soltarTudoDaTela);
  window.addEventListener('blur', soltarTudoDaTela);

  /* ---------- knobs: arrastar para cima e para baixo, ou a rodinha ---------- */
  let knobAtivo = null;
  const canalKnob = () => CANAL(mapa.mapa.knobs.canal);
  const mandaKnob = (i, v) => { v = Math.max(0, Math.min(127, Math.round(v))); enviar([0xB0 | canalKnob(), mapa.mapa.knobs.cc[i], v]); return v; };
  $('knobs').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.knob'); if (!el || aprendendo() || e.button !== 0) return;
    garantirSom(); e.preventDefault();
    const i = +el.dataset.indice; knobAtivo = { i, y: e.clientY, v: lerKnob(i) ?? 64 };
  });
  window.addEventListener('pointermove', (e) => {
    if (!knobAtivo) return;
    const v = knobAtivo.v + (knobAtivo.y - e.clientY) * 0.8;
    mandaKnob(knobAtivo.i, v);
  });
  $('knobs').addEventListener('wheel', (e) => {
    const el = e.target.closest('.knob'); if (!el || aprendendo()) return;
    garantirSom(); e.preventDefault();
    const i = +el.dataset.indice; mandaKnob(i, (lerKnob(i) ?? 64) + (e.deltaY < 0 ? 3 : -3));
  }, { passive: false });

  /* ---------- joystick: arrastar; ao soltar, volta ao centro, como a mola da MPK ---------- */
  let joyAtivo = false, ultimoY = 0;
  function moverJoy(nx, ny) {
    const j = mapa.mapa.joystick;
    const bend = Math.max(0, Math.min(16383, Math.round(8192 + nx * 8191)));
    enviar([0xE0 | CANAL(j.x.canal ?? 1), bend & 0x7f, (bend >> 7) & 0x7f]);
    const y = Math.round(Math.abs(ny) * 127);
    const cima = ny > 0 ? y : 0, baixo = ny < 0 ? y : 0;
    if (j.y.tipo === 'cc') {
      // só manda o sentido que mudou, e zera o outro ao cruzar o centro
      if (ny >= 0 && ultimoY < 0 && j.y.ccBaixo != null) enviar([0xB0 | CANAL(j.y.canal), j.y.ccBaixo, 0]);
      if (ny <= 0 && ultimoY > 0) enviar([0xB0 | CANAL(j.y.canal), j.y.cc, 0]);
      if (ny > 0 || (ny === 0 && ultimoY > 0)) enviar([0xB0 | CANAL(j.y.canal), j.y.cc, cima]);
      if ((ny < 0 || (ny === 0 && ultimoY < 0)) && j.y.ccBaixo != null) enviar([0xB0 | CANAL(j.y.canal), j.y.ccBaixo, baixo]);
    }
    ultimoY = ny;
  }
  function moverJoyMouse(e) {
    const r = $('joystick').getBoundingClientRect(), R = r.width / 2;
    let nx = (e.clientX - (r.left + R)) / R, ny = -(e.clientY - (r.top + R)) / R;
    const m = Math.hypot(nx, ny); if (m > 1) { nx /= m; ny /= m; }
    moverJoy(nx, ny);
  }
  $('joystick').addEventListener('pointerdown', (e) => {
    if (aprendendo() || e.button !== 0) return;
    garantirSom(); e.preventDefault(); joyAtivo = true; moverJoyMouse(e);
  });
  window.addEventListener('pointermove', (e) => { if (joyAtivo) moverJoyMouse(e); });

  /* ---------- botões ---------- */
  const botao = (id, fn) => $(id).addEventListener('click', () => { if (aprendendo()) return; garantirSom(); fn(); marcar(); });
  function mudarOitava(d) {
    const o = deducao.estado.oitava + d; if (o < -4 || o > 4) return;
    pararArp(); deducao.estado.oitava = o; estado.base += 12 * d; construirTeclado(estado.base);
    estado.aviso = `teclas da tela na oitava ${o > 0 ? '+' : ''}${o}`;
  }
  botao('bt-oct-menos', () => mudarOitava(-1));
  botao('bt-oct-mais', () => mudarOitava(1));
  botao('bt-bank', () => { deducao.estado.banco = deducao.estado.banco === 'A' ? 'B' : 'A'; });
  botao('bt-full', () => { tela.full = !tela.full; });
  botao('bt-repeat', () => { tela.repeat = !tela.repeat; });
  botao('bt-cc', () => { tela.modoPad = tela.modoPad === 'cc' ? 'nota' : 'cc'; estado.aviso = tela.modoPad === 'cc' ? 'pads da tela escolhem o kit' : ''; });
  botao('bt-pc', () => { tela.modoPad = tela.modoPad === 'pc' ? 'nota' : 'pc'; estado.aviso = tela.modoPad === 'pc' ? 'pads da tela escolhem o timbre' : ''; });
  botao('bt-prog', () => {   // na tela, passa para o próximo timbre; o programa da MPK não muda
    let i = estado.timbre; do { i = (i + 1) % TIMBRES.length; } while (!TIMBRES[i]);
    escolherTimbre(i); estado.aviso = `timbre: ${TIMBRES[i].nome}`;
  });
  botao('bt-tap', () => {
    const t = performance.now(); if (tela.taps.length && t - tela.taps[tela.taps.length - 1] > 2000) tela.taps = [];
    tela.taps.push(t); if (tela.taps.length > 5) tela.taps.shift();
    if (tela.taps.length >= 2) {
      const media = (tela.taps[tela.taps.length - 1] - tela.taps[0]) / (tela.taps.length - 1);
      deducao.definirBpm(Math.max(30, Math.min(300, Math.round(60000 / media))));
    }
  });
  function pararArp() {
    if (tela.tocandoArp != null) soltaNota(tela.tocandoArp);
    tela.tocandoArp = null; tela.acorde = []; tela.passoArp = 0;
    document.querySelectorAll('.noArp').forEach((el) => el.classList.remove('noArp'));
  }
  botao('bt-arp', () => {
    tela.arp = !tela.arp; if (!tela.arp) pararArp();
    estado.aviso = tela.arp ? 'ARP: clique nas teclas para montar o acorde' : '';
  });

  /* ---------- relógio do arpejador (1/8) e do note repeat (1/16) ---------- */
  setInterval(() => {
    const agora = performance.now(), batida = 60000 / deducao.estado.bpm;
    if (tela.arp && tela.acorde.length && agora >= tela.proximoArp) {
      if (tela.tocandoArp != null) soltaNota(tela.tocandoArp);
      const n = tela.acorde[tela.passoArp % tela.acorde.length]; tela.passoArp++;
      ligaNota(n, tela.full ? 127 : 100); tela.tocandoArp = n; tela.proximoArp = agora + batida / 2;
    } else if (tela.arp && !tela.acorde.length && tela.tocandoArp != null) { soltaNota(tela.tocandoArp); tela.tocandoArp = null; }
    if (tela.repeat && tela.modoPad === 'nota' && tela.padsPresos.size && agora >= tela.proximoRepeat) {
      for (const [i, v] of tela.padsPresos) dispararPad(i, v);
      tela.proximoRepeat = agora + batida / 4;
    }
  }, 10);

  return tela;
}
