// Liga MIDI → mapa → dedução → tela e som. A pintura acontece no requestAnimationFrame, nunca no callback MIDI.
import { criarMidi } from './midi.js';
import { criarMapa, PADRAO } from './mapa.js';
import { criarDeducao } from './deducao.js';
import { criarSom, criarMotor } from './som.js';
import { ligarTela } from './tela.js';
import { ligarInstrumento } from './tela-instrumento.js';
import { descrever, nomeDaNota } from './mensagens.js';
import { TIMBRES, BANCOS, PARAMETROS, ROTULOS } from './timbres.js';
import { KITS, MONTADO, montarKit, validarMontado } from './kits.js';
import { ESTILOS, resolverEstilo } from './estilos.js';
import { guardar, carregar, apagar } from './estado.js';

const $ = (id) => document.getElementById(id);
const ROTULOS_ARP = ['1/4', '1/4T', '1/8', '1/8T', '1/16', '1/16T', '1/32', '1/32T', 'UP', 'DOWN', 'EXCL', 'INCL',
  'ORDER', 'RAND', 'LATCH', 'ARP OCT 1', 'ARP OCT 2', 'ARP OCT 3', 'ARP OCT 4',
  'SWING 50%', 'SWING 55%', 'SWING 57%', 'SWING 59%', 'SWING 61%', 'SWING 64%'];
const ROTULOS_KNOB = ['DIVISION', 'SWING', 'MODE', 'OCT', 'LATCH', 'SYNC', '+/−', ''];
const ORDEM_PADS = [4, 5, 6, 7, 0, 1, 2, 3];      // PAD 5–8 em cima, PAD 1–4 embaixo
const FLASH_PAD = 90;                              // ms mínimos com o pad aceso na tela

const mapa = criarMapa(PADRAO, window.localStorage);
const CHAVE_MONTADO = 'mpk.kitMontado';
let montado = (() => { try { return validarMontado(JSON.parse(window.localStorage.getItem(CHAVE_MONTADO))); } catch { return validarMontado(null); } })();
montarKit(montado);     // antes de qualquer motor nascer: a bateria lê as peças de KITS
const salvo = carregar(window.localStorage, TIMBRES.length, KITS.length);
const deducao = criarDeducao({ programa: mapa.programa(), canalPads: mapa.mapa.pads.canal });
const som = criarSom();

const estado = {
  teclas: new Map(), pads: new Map(), padsFlash: new Map(), knobs: Array(8).fill(null),
  jx: 0, jy: 0, base: mapa.base, ultimo: '—', conectada: false, nome: null, erro: null, aviso: '',
  timbre: salvo?.timbre ?? 0, kit: salvo?.kit ?? 0,
  foco: 'sintetizador', ultimaPeca: 0, salvoAplicado: false,
};

/* ---------- persistência ---------- */
function retrato() {
  const s = som.sintetizador, b = som.bateria;
  return {
    timbre: estado.timbre, kit: estado.kit,
    parametros: s ? s.parametros : (salvo?.parametros ?? []),
    ajustes: b ? b.todosAjustes : (salvo?.ajustes ?? []),
    ajustesKit: b ? b.todosAjustesKit : (salvo?.ajustesKit ?? []),
  };
}
let salvarTimer = null;
function agendarSalvar() {
  clearTimeout(salvarTimer);
  salvarTimer = setTimeout(() => guardar(window.localStorage, retrato(), TIMBRES.length, KITS.length), 500);
}
function aplicarSalvo() {
  if (estado.salvoAplicado || !salvo || !som.sintetizador) return;
  estado.salvoAplicado = true;
  salvo.parametros.forEach((p, i) => { for (const [k, v] of Object.entries(p)) som.sintetizador.definirParametro(k, v, i); });
  salvo.ajustes.forEach((lista, k) => lista.forEach((aj, i) => som.bateria.ajustar(i, aj, k)));
  salvo.ajustesKit.forEach((ak, k) => som.bateria.ajustarKit(ak, k));
}
const ROTULOS_BATERIA = ['AFINAÇÃO', 'DECAIM', 'TOM', 'NÍVEL', 'KIT AFIN', 'KIT DEC', 'KIT TOM', 'KIT VOL'];
// knob 0..127 ↔ ajuste da bateria
const AJUSTE = {
  afinacao: { real: (v) => (v / 127) * 24 - 12, knob: (a) => ((a + 12) / 24) * 127 },
  decaimento: { real: (v) => 0.25 * 16 ** (v / 127), knob: (a) => (Math.log(a / 0.25) / Math.log(16)) * 127 },
  tom: { real: (v) => v / 127, knob: (a) => a * 127 },
  nivel: { real: (v) => (v / 127) * 1.5, knob: (a) => (a / 1.5) * 127 },
};
const CHAVES_AJUSTE = ['afinacao', 'decaimento', 'tom', 'nivel'];

function focar(foco, peca) {
  const mudou = foco !== estado.foco || (foco === 'bateria' && peca !== estado.ultimaPeca);
  estado.foco = foco;
  if (foco === 'bateria') estado.ultimaPeca = peca;
  if (mudou) estado.knobs.fill(null);
}
let sujo = true;
const marcar = () => { sujo = true; };

/* ---------- construção da tela ---------- */
const knobEls = [];
(function construirKnobs() {
  const raiz = $('knobs');
  for (let i = 0; i < 8; i++) {
    const el = document.createElement('div');
    el.className = 'knob'; el.dataset.controle = 'knob'; el.dataset.indice = i;
    el.innerHTML = `<svg viewBox="0 0 64 64"><path class="fundo" d="" stroke="#2c2c33" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path class="arco" d="" stroke="#ff7a1a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="15" fill="#26262c" stroke="#2c2c33"/></svg>
      <div class="valor">—</div><div class="nome">K${i + 1} · CC ${mapa.mapa.knobs.cc[i]}</div>
      <span class="param">${ROTULOS[PARAMETROS[i]]}</span>
      <span class="arp ${ROTULOS_KNOB[i] ? '' : 'vazio'}">${ROTULOS_KNOB[i] || '·'}</span>`;
    el.querySelector('.fundo').setAttribute('d', arco(135, 405));
    raiz.appendChild(el);
    knobEls.push(el);
  }
})();

function arco(a0, a1) {
  const r = 25, cx = 32, cy = 32;
  const p = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1), grande = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${grande} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const padEls = [];
(function construirPads() {
  const raiz = $('pads');
  for (const i of ORDEM_PADS) {
    const el = document.createElement('div');
    el.className = 'pad'; el.dataset.controle = 'pad'; el.dataset.indice = i;
    el.innerHTML = `<span class="peca">PAD ${i + 1}</span><span class="nota">—</span>`;
    raiz.appendChild(el);
    padEls[i] = el;
  }
})();

$('rotulos').innerHTML = ROTULOS_ARP.map((r) => `<span>${r.replace(' ', '<br>')}</span>`).join('');

// banco a que um índice global de timbre pertence
const bancoDe = (i) => { let b = BANCOS[0]; for (const x of BANCOS) if (i >= x.de) b = x; return b; };
const timbreEls = [];                 // índice global → casa na faixa
(function construirTimbres() {
  const raiz = $('timbres');
  for (const [k, b] of BANCOS.entries()) {
    const linha = document.createElement('div'); linha.className = 'banco';
    linha.innerHTML = `<div class="banco-nome">${b.nome}</div><div class="timbres"></div>`;
    const grade = linha.querySelector('.timbres');
    const casas = (BANCOS[k + 1]?.de ?? TIMBRES.length) - b.de;   // um banco termina onde o próximo começa
    for (let c = 0; c < casas; c++) {
      const i = b.de + c, t = TIMBRES[i], el = document.createElement('div');
      el.className = 'timbre' + (t ? '' : ' vazio'); el.dataset.timbre = i;
      el.innerHTML = `<span class="n">${c + 1}</span><span class="nome">${t ? t.nome : 'em breve'}</span>`;
      if (t) el.addEventListener('click', () => { escolherTimbre(i); marcar(); });
      grade.appendChild(el); timbreEls[i] = el;
    }
    raiz.appendChild(linha);
  }
})();

const kitEls = [];
(function construirKits() {
  const raiz = $('kits');
  for (let i = 0; i < 8; i++) {
    const k = KITS[i], el = document.createElement('div');
    el.className = 'timbre' + (k ? '' : ' vazio'); el.dataset.kit = i;
    el.innerHTML = `<span class="n">${i + 1}</span><span class="nome">${k ? k.nome : 'em breve'}</span>`;
    if (k) el.addEventListener('click', () => { escolherKit(i); marcar(); });
    raiz.appendChild(el); kitEls.push(el);
  }
})();

/* ---------- estilos e kit montado ---------- */
const estiloEls = ESTILOS.map((e) => resolverEstilo(e, TIMBRES, KITS)).filter(Boolean).map((e) => {
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'estilo';
  el.innerHTML = `<small>${e.familia}</small>${e.nome}`;
  el.addEventListener('click', () => {
    escolherTimbre(e.indiceTimbre); escolherKit(e.indiceKit);
    estiloAtual = e; $('estilo-bpm').textContent = `· ${e.familia} ${e.nome}: ${e.bpm} BPM`;
    marcar();
  });
  $('estilos').appendChild(el);
  return { el, e };
});
let estiloAtual = null;
(function construirMontado() {
  const raiz = $('montado');
  for (let i = 0; i < 8; i++) {
    const rot = document.createElement('label'); rot.textContent = `Pad ${i + 1}`;
    const sel = document.createElement('select'); sel.id = `montado-${i}`; sel.setAttribute('aria-label', `peça do pad ${i + 1}`);
    KITS.forEach((k, ki) => {
      if (ki === MONTADO) return;
      const g = document.createElement('optgroup'); g.label = k.nome;
      k.pecas.forEach((p, pi) => { const o = document.createElement('option'); o.value = `${ki}:${pi}`; o.textContent = p.nome; g.appendChild(o); });
      sel.appendChild(g);
    });
    sel.value = montado[i].join(':');
    sel.addEventListener('change', () => {
      montado[i] = sel.value.split(':').map(Number);
      montarKit(montado);
      try { window.localStorage.setItem(CHAVE_MONTADO, JSON.stringify(montado)); } catch { /* sem espaço */ }
      if (som.bateria && estado.kit === MONTADO) som.pad(i, 100);    // ouve na hora o que escolheu
    });
    rot.appendChild(sel); raiz.appendChild(rot);
  }
})();
function pintarMontado() { $('montado').hidden = estado.kit !== MONTADO; }

function escolherKit(i) {
  if (!KITS[i] || i === estado.kit) return;
  estado.kit = i;
  som.definirKit(i);
  estado.aviso = `kit ${i + 1}: ${KITS[i].nome}`;
  agendarSalvar();
}

function escolherTimbre(i) {
  if (!TIMBRES[i] || i === estado.timbre) return;
  estado.timbre = i;
  som.definirTimbre(i);
  estado.knobs.fill(null);          // o knob físico é absoluto: mostra o guardado até ele girar
  const b = bancoDe(i);
  estado.aviso = `${b.nome} · ${i - b.de + 1}: ${TIMBRES[i].nome}`;
  agendarSalvar();
}

const teclaEls = new Map();   // nota → elemento
function construirTeclado(base) {
  const brancas = $('brancas'), pretas = $('pretas');
  brancas.innerHTML = ''; pretas.innerHTML = ''; teclaEls.clear();
  let idxBranca = 0;
  for (let n = base; n <= base + 24; n++) {
    const nome = nomeDaNota(n), el = document.createElement('div');
    el.dataset.nota = n;
    if (nome.includes('#')) {
      el.className = 'preta'; el.style.left = `${(idxBranca / 15) * 100 - 2.1}%`;
      pretas.appendChild(el);
    } else {
      el.className = 'branca'; el.innerHTML = `<span>${nome}</span>`;
      brancas.appendChild(el); idxBranca++;
    }
    teclaEls.set(n, el);
  }
}
construirTeclado(estado.base);

/* ---------- eventos de controle ---------- */
function tratar(ev) {
  switch (ev.controle) {
    case 'tecla':
      {
        const noInstrumento = instrumento.tecla(ev.nota, ev.velocidade, ev.ligado);
        if (ev.ligado) { estado.teclas.set(ev.nota, ev.velocidade); if (!noInstrumento) som.teclaOn(ev.nota, ev.velocidade); focar('sintetizador'); }
        else { estado.teclas.delete(ev.nota); if (!noInstrumento) som.teclaOff(ev.nota); }
      }
      if (ev.base !== estado.base && !noCaminhoDaTela) { estado.base = ev.base; construirTeclado(estado.base); }
      break;
    case 'pad': {
      const chave = ev.banco + ev.indice;
      if (ev.ligado) { estado.pads.set(chave, ev.velocidade); estado.padsFlash.set(chave, performance.now()); if (!instrumento.pad(ev.indice, ev.velocidade)) som.pad(ev.indice, ev.velocidade); focar('bateria', ev.indice); }
      else estado.pads.delete(chave);
      if (ev.novo) estado.aviso = `banco B: pad ${ev.indice + 1} = nota ${ev.nota} (registrado)`;
      break;
    }
    case 'knob':
      if (instrumento.aberto) { instrumento.knob(ev.indice, ev.valor); break; }   // K1 a K8 mandam no sampler
      estado.knobs[ev.indice] = ev.valor;
      if (estado.foco === 'bateria' && som.bateria) {
        const chave = CHAVES_AJUSTE[ev.indice % 4], valor = AJUSTE[chave].real(ev.valor);
        if (ev.indice < 4) som.bateria.ajustar(estado.ultimaPeca, { [chave]: valor });
        else som.bateria.ajustarKit({ [chave]: valor });
      } else som.knob(ev.indice, ev.valor);
      agendarSalvar();
      break;
    case 'joystick':
      if (ev.eixo === 'x') { estado.jx = ev.valor; som.bend(ev.valor); }
      else if (ev.sentido === 'baixo') { estado.jy = -ev.valor; som.brilho(ev.valor); }   // para baixo, brilho
      else { estado.jy = ev.valor; som.mod(ev.valor); }                                   // para cima põe vibrato
      break;
    case 'program':
      if (TIMBRES[ev.valor]) escolherTimbre(ev.valor);
      break;
    case 'cc':
      // pads em modo CC mandam CC 20–27 no canal 10: escolhe o kit
      if (ev.canal === mapa.mapa.pads.canal && ev.cc >= 20 && ev.cc < 28 && ev.valor > 0 && KITS[ev.cc - 20]) escolherKit(ev.cc - 20);
      break;
    case 'aprendido':
      estado.aviso = `aprendido: ${ev.alvo} ${ev.alvo === 'pad' ? ev.indice + 1 + ' (banco ' + ev.banco + ')' : ev.alvo === 'knob' ? ev.indice + 1 : ev.indice} ← ${descrever(ev.mensagem)}`;
      sairDoAprender();
      break;
    default: break;
  }
}

let noCaminhoDaTela = false;   // nota vinda de um clique: a oitava da tela é a dos botões OCT
function aoMensagem(m, origem) {
  noCaminhoDaTela = origem === 'injetado';
  estado.ultimo = descrever(m) + (origem === 'injetado' ? ' (injetado)' : '');
  const ev = mapa.resolver(m);
  if (ev) { tratar(ev); deducao.alimentar(ev); }
  marcar();
}

function soltarTudo(motivo) {
  som.sintetizador?.soltarTudo();
  som.sampler?.soltarTudo();
  estado.teclas.clear(); estado.pads.clear();
  estado.aviso = `notas soltas (${motivo})`;
  marcar();
}

const midi = criarMidi({
  aoMensagem,
  aoEstado: (s) => {
    const caiu = estado.conectada && !s.conectada;
    Object.assign(estado, { conectada: s.conectada, nome: s.nome, erro: s.erro });
    if (caiu) soltarTudo('MPK desconectada');
    marcar();
  },
});

mapa.aoMudar(() => { deducao.definirPrograma(mapa.programa()); marcar(); });

const instrumento = ligarInstrumento({ $, midi, mapa, deducao, estado, som, marcar });

// controladora clicável: o valor de partida do knob é o que a tela mostra (girado ou guardado)
const tela = ligarTela({ $, midi, mapa, deducao, estado, marcar, escolherTimbre, TIMBRES, construirTeclado,
  lerKnob: (i) => { const t = knobEls[i].querySelector('.valor').textContent; return t === '—' ? null : +t; } });
setInterval(() => { if (deducao.tique(performance.now())) marcar(); }, 250);

/* ---------- modo aprender ---------- */
let alvoEl = null;
function sairDoAprender() {
  document.body.classList.remove('aprendendo');
  $('bt-aprender').classList.remove('ativo');
  if (alvoEl) alvoEl.classList.remove('alvo');
  alvoEl = null;
  mapa.cancelarAprender();
}
$('bt-aprender').addEventListener('click', () => {
  if (document.body.classList.contains('aprendendo')) { sairDoAprender(); estado.aviso = ''; }
  else { document.body.classList.add('aprendendo'); $('bt-aprender').classList.add('ativo'); estado.aviso = 'aprender: clique num pad, knob, X ou Y da tela'; }
  marcar();
});
document.querySelector('.controladora').addEventListener('click', (e) => {
  if (!document.body.classList.contains('aprendendo')) return;
  const el = e.target.closest('[data-controle]');
  if (!el) return;
  if (alvoEl) alvoEl.classList.remove('alvo');
  alvoEl = el; el.classList.add('alvo');
  const controle = el.dataset.controle;
  const indice = controle === 'joystick' ? el.dataset.indice : Number(el.dataset.indice);
  mapa.aprender(controle, indice, deducao.estado.banco);
  estado.aviso = `aprendendo ${controle} ${controle === 'pad' ? indice + 1 + ' (banco ' + deducao.estado.banco + ')' : controle === 'knob' ? indice + 1 : indice}: mexa nele na MPK`;
  marcar();
});
$('jx').dataset.controle = 'joystick'; $('jx').dataset.indice = 'x';
$('jy').dataset.controle = 'joystick'; $('jy').dataset.indice = 'y';

/* ---------- botões ---------- */
$('bt-som').addEventListener('click', () => {
  som.ligar();
  som.definirTimbre(estado.timbre);
  som.definirKit(estado.kit);
  aplicarSalvo();
  instrumento.aoLigar();
  // sem controladora: pede o MIDI de novo dentro do clique, que é quando o Chrome mostra a pergunta de permissão
  if (!estado.conectada) midi.iniciar();
  $('bt-som').textContent = 'som ligado'; $('bt-som').classList.add('ligado');
  marcar();
});
$('bt-som').addEventListener('dblclick', () => soltarTudo('duplo clique'));
$('bt-exportar').addEventListener('click', (e) => {
  e.preventDefault();
  const blob = new Blob([mapa.exportar()], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mapa.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('bt-restaurar').addEventListener('click', (e) => {
  e.preventDefault();
  mapa.restaurar(); estado.base = mapa.base; construirTeclado(estado.base);
  estado.aviso = 'mapa restaurado ao medido'; marcar();
});
let zerarArmado = 0;
$('bt-zerar').addEventListener('click', (e) => {
  e.preventDefault();
  if (performance.now() - zerarArmado < 3000) { apagar(window.localStorage); location.reload(); return; }
  zerarArmado = performance.now();
  estado.aviso = 'clique de novo em 3 s para zerar timbre, kit, knobs e ajustes'; marcar();
});

/* ---------- pintura ---------- */
function texto(id, s) { const el = $(id); if (el.textContent !== s) el.textContent = s; }
function sub(id, s, aceso, classe = 'aceso') {
  const el = $(id); const span = el.querySelector('.sub');
  if (span && span.textContent !== s) span.textContent = s;
  el.classList.toggle(classe, !!aceso);
}

function pintar() {
  requestAnimationFrame(pintar);
  instrumento.pintar();
  pintarMontado();
  for (const { el, e } of estiloEls) el.classList.toggle('ativo', e.indiceTimbre === estado.timbre && e.indiceKit === estado.kit);
  const agora = performance.now();
  const flashVivo = [...estado.padsFlash.values()].some((t) => agora - t < FLASH_PAD + 20);
  if (!sujo && !flashVivo && !som.ligado) return;
  sujo = false;
  const d = deducao.estado;

  // status
  const luz = $('luz');
  luz.classList.toggle('on', estado.conectada); luz.classList.toggle('erro', !!estado.erro);
  texto('status', estado.erro ? estado.erro : estado.conectada ? `${estado.nome} conectada` : estado.nome ? `${estado.nome} desconectada` : 'nenhuma controladora MIDI');
  if (som.ligado) { const l = som.latencia(); texto('latencia', `latência ${l.base.toFixed(1)} ms · saída ${l.saida.toFixed(1)} ms · ${l.taxa} Hz`); }

  // teclas
  for (const [nota, el] of teclaEls) el.classList.toggle('acesa', estado.teclas.has(nota));
  texto('texto-oitava', `oct ${d.oitava > 0 ? '+' : ''}${d.oitava} · ${nomeDaNota(estado.base)}–${nomeDaNota(estado.base + 24)} (notas ${estado.base}–${estado.base + 24})`);
  texto('texto-vozes', `8 vozes · ${som.vozes} tocando`);

  // pads: nome da peça do kit e nota
  const banco = d.banco, notas = mapa.mapa.pads['banco' + banco], pecas = KITS[estado.kit].pecas;
  texto('rotulo-pads', `Pads · canal ${mapa.mapa.pads.canal} · banco ${banco} · kit ${KITS[estado.kit].nome}`);
  for (let i = 0; i < 8; i++) {
    const chave = banco + i, el = padEls[i];
    const aceso = estado.pads.has(chave) || agora - (estado.padsFlash.get(chave) ?? -1e9) < FLASH_PAD;
    el.classList.toggle('aceso', aceso);
    const n = notas[i]; const s = n == null ? '—' : String(n);
    const span = el.querySelector('.nota'); if (span.textContent !== s) span.textContent = s;
    const nome = el.querySelector('.peca'), sn = pecas[i] ? pecas[i].nome.toUpperCase() : `PAD ${i + 1}`;
    if (nome.textContent !== sn) nome.textContent = sn;
  }
  for (let i = 0; i < 8; i++) kitEls[i].classList.toggle('ativo', i === estado.kit);

  // knobs: valor girado, ou o guardado do timbre / da peça (em cinza); rótulo conforme o foco
  const focoBateria = estado.foco === 'bateria';
  const guardados = som.sintetizador ? som.sintetizador.parametros[estado.timbre] : null;
  const ajPeca = som.bateria ? som.bateria.ajustes[estado.ultimaPeca] : null, ajKit = som.bateria ? som.bateria.ajustesKit : null;
  for (let i = 0; i < 8; i++) {
    const el = knobEls[i];
    let v = estado.knobs[i], guardado = false;
    if (v == null) {
      if (focoBateria && ajPeca) { const a = (i < 4 ? ajPeca : ajKit)[CHAVES_AJUSTE[i % 4]]; v = Math.round(Math.min(127, Math.max(0, AJUSTE[CHAVES_AJUSTE[i % 4]].knob(a)))); guardado = true; }
      else if (!focoBateria && guardados) { v = Math.round(guardados[PARAMETROS[i]] * 127); guardado = true; }
    }
    const rotulo = el.querySelector('.param'), sr = focoBateria ? ROTULOS_BATERIA[i] : ROTULOS[PARAMETROS[i]];
    if (rotulo.textContent !== sr) rotulo.textContent = sr;
    el.querySelector('.arco').setAttribute('d', v ? arco(135, 135 + (270 * v) / 127) : '');
    el.querySelector('.arco').setAttribute('stroke', guardado ? '#7c5a3a' : '#ff7a1a');
    const sv = el.querySelector('.valor'), s = v == null ? '—' : String(v);
    if (sv.textContent !== s) sv.textContent = s;
    sv.classList.toggle('guardado', guardado);
    const nome = el.querySelector('.nome'), sn = `K${i + 1} · CC ${mapa.mapa.knobs.cc[i]}`;
    if (nome.textContent !== sn) nome.textContent = sn;
  }

  // joystick
  // X = pitch bend (lados). Y = CC 1 para cima (vibrato) e CC 2 para baixo (brilho); jy vai de −127 a 127
  const mod = Math.abs(estado.jy) / 127;
  $('ponto').style.transform = `translate(${((estado.jx / 8192) * 28).toFixed(1)}px, ${((-estado.jy / 127) * 28).toFixed(1)}px)`;
  $('ponto').style.boxShadow = `0 0 ${Math.round(12 + mod * 20)}px rgba(224,56,46,${(0.6 + mod * 0.4).toFixed(2)})`;
  texto('jx', (estado.jx > 0 ? '+' : '') + estado.jx); texto('jy', (estado.jy > 0 ? '+' : '') + estado.jy);

  // botões locais deduzidos
  sub('bt-arp', tela.arp ? '1/8' : d.arp ? (d.divisao || `${d.intervaloArp} ms`) : 'off', tela.arp || d.arp);
  sub('bt-tap', `${d.bpm} bpm`, false);
  sub('bt-oct-mais', `oct ${d.oitava > 0 ? '+' : ''}${d.oitava}`, d.oitava > 0);
  $('bt-oct-menos').classList.toggle('aceso', d.oitava < 0);
  sub('bt-full', tela.full || d.fullLevel ? 'on' : 'off', tela.full || d.fullLevel);
  sub('bt-repeat', tela.repeat || d.noteRepeat ? 'on' : 'off', tela.repeat || d.noteRepeat);
  sub('bt-bank', banco, banco === 'B', 'verde');
  sub('bt-cc', tela.modoPad === 'cc' || d.cc ? 'on' : 'off', tela.modoPad === 'cc' || d.cc);
  sub('bt-pc', tela.modoPad === 'pc' || d.progChange ? 'on' : 'off', tela.modoPad === 'pc' || d.progChange);
  sub('bt-prog', d.programa, false);

  // visor
  const nomeTimbre = TIMBRES[estado.timbre]?.nome ?? '—';
  const visor = estado.conectada || estado.ultimo !== '—'
    ? `PGM: ${d.programa}<br>BPM: ${d.bpm}<br><span class="fraco">oct ${d.oitava} · banco ${banco} · timbre: ${nomeTimbre}<br>knobs: ${focoBateria ? 'bateria · ' + (pecas[estado.ultimaPeca]?.nome ?? '') : 'sintetizador'}</span>`
    : 'PGM: —<br>BPM: —<br><span class="fraco">esperando a MPK</span>';
  if ($('visor').innerHTML !== visor) $('visor').innerHTML = visor;

  // faixa de timbres
  timbreEls.forEach((el, i) => el.classList.toggle('ativo', i === estado.timbre));

  // rodapé
  texto('ultimo', estado.ultimo + (estado.aviso ? `   ·   ${estado.aviso}` : ''));
  const b = mapa.mapa.pads.bancoB.filter((n) => n != null).length;
  texto('mapa-info', `${mapa.programa()} · medido ${mapa.mapa.medido} · banco B ${b}/8`);
}
requestAnimationFrame(pintar);

/* ---------- demos: renderiza cada timbre fora do ar e manda para o servidor ---------- */
const FRASES = {
  // [nota, início s, duração s, velocidade]
  'Baixo Moog': [[36, 0, .22, 110], [36, .25, .22, 90], [43, .5, .22, 100], [41, .75, .45, 95], [36, 1.25, .22, 110], [36, 1.5, .22, 90], [39, 1.75, .22, 100], [38, 2, .7, 105], [36, 2.9, 1.2, 115]],
  'Pad Juno': [[60, 0, 3.2, 80], [64, 0, 3.2, 75], [67, 0, 3.2, 78], [71, 0.02, 3.2, 70]],
  'Piano elétrico': [[60, 0, 1.4, 100], [64, .3, 1.1, 85], [67, .6, .8, 90], [72, .9, 1.6, 110], [55, 2, 2.5, 95], [62, 2, 2.5, 80], [65, 2, 2.5, 85], [69, 2.02, 2.5, 90]],
  'Órgão': [[55, 0, 1.9, 100], [60, 0, 1.9, 100], [64, 0, 1.9, 100], [57, 2, 2.2, 100], [60, 2, 2.2, 100], [65, 2, 2.2, 100], [48, 2, 2.2, 100]],
  'Lead 303': [[45, 0, .18, 120], [45, .25, .18, 70], [57, .5, .3, 110], [45, .75, .18, 70], [48, 1, .18, 100], [45, 1.25, .18, 70], [52, 1.5, .4, 120], [50, 1.75, .18, 80], [45, 2, .18, 110], [45, 2.25, .18, 70], [60, 2.5, .6, 125], [57, 2.75, .9, 100], [45, 3.75, 1, 115]],
  'Strings': [[48, 0, 4.2, 80], [55, 0, 4.2, 75], [60, 0, 4.2, 80], [64, 0.05, 4.2, 70], [67, 0.1, 4.2, 65]],
  'Brass': [[55, 0, .4, 110], [55, .5, .4, 100], [60, 1, .9, 120], [59, 2, .4, 100], [60, 2.5, .4, 105], [62, 3, 1.5, 120], [50, 3, 1.5, 110], [55, 3, 1.5, 100]],
  'Pluck': [[60, 0, .3, 100], [64, .2, .3, 90], [67, .4, .3, 110], [72, .6, .3, 95], [67, .8, .3, 85], [64, 1, .3, 100], [60, 1.2, .3, 90], [62, 1.5, .3, 105], [65, 1.7, .3, 95], [69, 1.9, .3, 110], [74, 2.1, .3, 100], [69, 2.3, .3, 90], [65, 2.5, .3, 95], [62, 2.7, .3, 85], [60, 3.1, 1.5, 120], [64, 3.1, 1.5, 110], [67, 3.1, 1.5, 115]],
  // baião em Lá menor: melodia e, no fim, o acorde com baixo
  'Cavaquinho': [[67, 0, .12, 110], [72, .15, .12, 100], [76, .3, .12, 105], [79, .45, .25, 115], [76, .75, .12, 95], [72, .9, .12, 100], [69, 1.05, .25, 105], [72, 1.4, .5, 110]],
  'Violão de 7': [[43, 0, .3, 110], [48, .35, .3, 100], [52, .7, .3, 100], [55, 1.05, .3, 105], [53, 1.4, .3, 100], [52, 1.75, .3, 100], [50, 2.1, .3, 95], [48, 2.45, .8, 110]],
  'Ocarina': [[72, 0, .42, 95], [76, .45, .42, 100], [79, .9, .85, 105], [76, 1.8, .3, 95], [74, 2.15, .3, 95], [72, 2.5, 1.2, 100]],
  'Harpa de fada': [[60, 0, 1, 90], [64, .12, 1, 90], [67, .24, 1, 95], [72, .36, 1, 95], [76, .48, 1, 100], [79, .6, 1, 100], [84, .72, 1.4, 105], [79, 1.8, 1, 90], [76, 1.95, 1, 90], [72, 2.1, 1.5, 95]],
  'Flauta SNES': [[69, 0, .6, 95], [72, .65, .3, 95], [74, 1, .6, 100], [76, 1.65, 1.2, 105], [74, 3, .3, 90], [72, 3.35, .9, 95]],
  'Cordas SNES': [[57, 0, 1.6, 90], [60, 0, 1.6, 90], [64, 0, 1.6, 90], [53, 1.7, 1.6, 95], [60, 1.7, 1.6, 95], [65, 1.7, 1.6, 95]],
  'Fanfarra': [[60, 0, .14, 105], [60, .18, .14, 100], [60, .36, .14, 105], [65, .55, .55, 115], [67, 1.15, .55, 115], [72, 1.75, 1.3, 125], [67, 1.75, 1.3, 115], [64, 1.75, 1.3, 110]],
  'Coral de templo': [[57, 0, 1.9, 90], [64, 0, 1.9, 90], [69, 0, 1.9, 90], [55, 2, 1.9, 95], [62, 2, 1.9, 95], [67, 2, 1.9, 95]],
  'Pulso Game Boy': [[72, 0, .1, 100], [76, .12, .1, 100], [79, .24, .1, 100], [84, .36, .3, 110], [79, .72, .1, 100], [84, .84, .1, 100], [88, .96, .5, 115], [86, 1.6, .15, 100], [84, 1.8, .15, 100], [81, 2, .6, 105]],
  'Baixo Mega Drive': [[36, 0, .18, 115], [36, .25, .1, 90], [48, .4, .15, 110], [36, .6, .18, 100], [43, .85, .18, 110], [46, 1.1, .18, 110], [48, 1.35, .3, 120], [36, 1.8, .18, 115], [36, 2.05, .1, 90], [48, 2.2, .15, 110]],
  'Acordeón vallenato': [[64, 0, .18, 110], [67, .2, .18, 100], [69, .4, .18, 105], [71, .6, .35, 115], [69, 1, .18, 100], [67, 1.2, .18, 100], [64, 1.4, .35, 110], [62, 1.8, .18, 100], [60, 2, .5, 105]],
  'Gaita colombiana': [[57, 0, .6, 100], [60, .7, .3, 95], [62, 1.05, .6, 105], [60, 1.7, .3, 95], [57, 2.05, .9, 100]],
  'Guitarra chicha': [[64, 0, .15, 110], [64, .2, .15, 90], [67, .4, .15, 105], [69, .6, .3, 115], [67, 1, .15, 95], [64, 1.2, .15, 100], [62, 1.4, .3, 110], [60, 1.8, .6, 100]],
  'Órgão sonidero': [[57, 0, .3, 100], [60, 0, .3, 100], [64, 0, .3, 100], [59, .5, .3, 100], [62, .5, .3, 100], [65, .5, .3, 100], [60, 1, .8, 100], [64, 1, .8, 100], [67, 1, .8, 100]],
  'Sanfona': [[57, 0, .35, 100], [60, .4, .2, 90], [64, .6, .35, 100], [62, 1, .2, 90], [60, 1.2, .35, 95], [57, 1.6, .35, 100], [55, 2, .3, 90], [57, 2.35, 1.4, 100], [45, 2.35, 1.4, 90], [52, 2.35, 1.4, 85], [55, 2.35, 1.4, 85], [60, 2.35, 1.4, 85]],
  // pífano: frase aguda de banda cabaçal (as receitas já tocam uma oitava acima)
  'Pífano': [[60, 0, .28, 100], [62, .3, .28, 95], [64, .6, .5, 110], [62, 1.1, .2, 90], [60, 1.3, .28, 100], [57, 1.6, .5, 105], [60, 2.1, .28, 95], [62, 2.4, .28, 100], [64, 2.7, .28, 110], [67, 3, 1.4, 120]],
};
const FRASE_PADRAO = [[60, 0, .5, 100], [64, .5, .5, 90], [67, 1, .5, 100], [72, 1.5, 1.5, 110], [60, 3, 1.5, 90], [64, 3, 1.5, 90], [67, 3, 1.5, 90]];

function paraWav(buffer) {
  const canal = buffer.getChannelData(0), n = canal.length, taxa = buffer.sampleRate;
  const bytes = new ArrayBuffer(44 + n * 2), v = new DataView(bytes);
  const texto = (p, s) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  texto(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); texto(8, 'WAVE'); texto(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, taxa, true);
  v.setUint32(28, taxa * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); texto(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, canal[i])); v.setInt16(44 + i * 2, s < 0 ? s * 32768 : s * 32767, true); }
  return new Blob([bytes], { type: 'audio/wav' });
}

async function gravarDemo(i, segundos = 5) {
  const t = TIMBRES[i]; if (!t) throw new Error('timbre ' + i);
  const taxa = 44100, off = new OfflineAudioContext(1, taxa * segundos, taxa);
  const motor = criarMotor(off);
  motor.sintetizador.definirTimbre(i);
  const frase = FRASES[t.nome] || FRASE_PADRAO;
  for (const [nota, inicio, dur, vel] of frase) { motor.sintetizador.tocar(nota, vel, inicio); motor.sintetizador.soltar(nota, inicio + dur); }
  const buffer = await off.startRendering();
  const wav = paraWav(buffer);
  const nome = `${i + 1}-${t.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}.wav`;
  const r = await fetch(`/gravar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: wav });
  let pico = 0; for (const x of buffer.getChannelData(0)) { const a = Math.abs(x); if (a > pico) pico = a; }
  return { nome, bytes: wav.size, pico: +pico.toFixed(3), resposta: r.status };
}
async function gravarDemos() { const r = []; for (let i = 0; i < TIMBRES.length; i++) r.push(await gravarDemo(i)); return r; }

// padrão de 4 compassos a 120 bpm: [peça, tempo em semicolcheias (0..63), velocidade]
const PADRAO_KIT = (() => {
  const ev = [];
  for (let c = 0; c < 4; c++) {
    const b = c * 16;
    ev.push([0, b, 120], [0, b + 8, 110], [1, b + 4, 105], [1, b + 12, 110]);
    if (c === 1 || c === 3) ev.push([0, b + 10, 90]);
    for (let s = 0; s < 16; s += 2) ev.push([s === 14 ? 4 : 3, b + s, s % 4 === 0 ? 95 : 70]);
    if (c === 3) ev.push([2, b + 4, 100], [2, b + 12, 110], [6, b + 6, 90], [6, b + 9, 80], [5, b + 13, 100], [5, b + 14, 110], [5, b + 15, 120]);
    if (c === 2) ev.push([6, b + 7, 85]);
  }
  ev.push([7, 64, 110], [0, 64, 120]);
  return ev;
})();

// baião, 4 compassos de 2/4 (8 semicolcheias cada): zabumba grave no 1 e no "e" do 2, bacalhau respondendo,
// triângulo fechado em toda semicolcheia com o aberto nas acentuadas; no fim pandeiro, agogô e ganzá entram
const PADRAO_FORRO = (() => {
  const ev = [];
  for (let c = 0; c < 8; c++) {
    const b = c * 8;
    ev.push([0, b, 120], [0, b + 3, 105], [1, b + 2, 85], [1, b + 5, 80], [1, b + 6, 95]);
    for (let s = 0; s < 8; s++) ev.push([s === 2 || s === 6 ? 2 : 3, b + s, s % 2 === 0 ? 95 : 70]);
    if (c >= 4) ev.push([4, b, 100], [4, b + 4, 90], [5, b + 2, 85], [5, b + 6, 90]);
    if (c >= 6) ev.push([6, b + 1, 90], [6, b + 4, 100], [7, b + 2, 80], [7, b + 6, 85]);
  }
  ev.push([0, 64, 120], [2, 64, 110], [6, 64, 100]);
  return ev;
})();

// cumbia em dois compassos repetidos: guacharaca e maracón em colcheias, llamador no contratempo, tambora e alegre em cima
const PADRAO_CUMBIA = (() => { const p = []; for (let c = 0; c < 4; c++) { const b = c * 16;
  for (let s = 0; s < 16; s += 2) { p.push([5, b + s, s % 4 === 0 ? 110 : 80]); p.push([6, b + s + 1, 70]); }
  p.push([2, b + 4, 105], [2, b + 12, 105], [0, b, 120], [0, b + 8, 95], [0, b + 10, 110], [3, b + 6, 90], [4, b + 14, 100], [1, b + 3, 80], [1, b + 11, 80]);
  if (c % 2) p.push([7, b + 13, 90], [3, b + 15, 85]); } return p; })();
async function gravarDemoKit(i = 0, bpm = 120) {
  const k = KITS[i]; if (!k) throw new Error('kit ' + i);
  const taxa = 44100, segundos = 10, off = new OfflineAudioContext(1, taxa * segundos, taxa);
  const motor = criarMotor(off);
  motor.bateria.definirKit(i);
  const semi = 60 / bpm / 4;
  const padrao = k.nome === 'Forró' ? PADRAO_FORRO : k.nome === 'Cumbia' ? PADRAO_CUMBIA : PADRAO_KIT;
  for (const [peca, t, vel] of padrao) motor.bateria.bater(peca, vel, 0.05 + t * semi);
  const buffer = await off.startRendering();
  const wav = paraWav(buffer);
  const nome = `kit-${k.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}.wav`;
  const r = await fetch(`/gravar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: wav });
  let pico = 0; for (const x of buffer.getChannelData(0)) { const a = Math.abs(x); if (a > pico) pico = a; }
  return { nome, bytes: wav.size, pico: +pico.toFixed(3), resposta: r.status };
}

/** Renderiza fora do ar para medição: programa(motor) agenda os eventos; devolve as amostras. */
async function renderizar(segundos, programa) {
  const taxa = 44100, off = new OfflineAudioContext(1, Math.ceil(taxa * segundos), taxa);
  const motor = criarMotor(off);
  programa(motor);
  const buffer = await off.startRendering();
  return { amostras: buffer.getChannelData(0), taxa };
}

/* ---------- arranque ---------- */
midi.iniciar();
window.mpk = { instrumento, injetar: midi.injetar, mapa, deducao, som, estado, salvo, retrato, nivel: () => som.nivel(), centroide: () => som.centroide(), escolherTimbre, escolherKit, gravarDemo, gravarDemos, gravarDemoKit, renderizar, soltarTudo, TIMBRES, KITS };
