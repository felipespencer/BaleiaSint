// Selftest sem a controladora: injeta mensagens cruas medidas na MPK mini 3 e confere os eventos.
// Rodar: node tools/selftest.mjs  (sai com 1 se reprovar)
import { decodificar, nomeDaNota } from '../mensagens.js';
import { criarMapa, PADRAO } from '../mapa.js';
import { criarDeducao } from '../deducao.js';

const falhas = [];
let total = 0;
function conferir(nome, obtido, esperado) {
  total++;
  const o = JSON.stringify(obtido), e = JSON.stringify(esperado);
  if (o !== e) falhas.push(`${nome}\n    esperado ${e}\n    obtido   ${o}`);
}
const parte = (obj, chaves) => Object.fromEntries(chaves.map((k) => [k, obj?.[k]]));

/* ---- mensagens.js ---- */
conferir('noteOn ch1', parte(decodificar([0x90, 48, 54]), ['tipo', 'canal', 'd1', 'd2']), { tipo: 'noteOn', canal: 1, d1: 48, d2: 54 });
conferir('noteOff ch1', parte(decodificar([0x80, 48, 0]), ['tipo', 'canal', 'd1']), { tipo: 'noteOff', canal: 1, d1: 48 });
conferir('noteOn vel 0 vira noteOff', decodificar([0x90, 60, 0]).tipo, 'noteOff');
conferir('noteOn ch10 (pad)', parte(decodificar([0x99, 45, 100]), ['tipo', 'canal', 'd1', 'd2']), { tipo: 'noteOn', canal: 10, d1: 45, d2: 100 });
conferir('cc 70', parte(decodificar([0xB0, 70, 5]), ['tipo', 'canal', 'd1', 'd2']), { tipo: 'cc', canal: 1, d1: 70, d2: 5 });
conferir('bend centro', decodificar([0xE0, 0, 64]).bend, 0);
conferir('bend mínimo', decodificar([0xE0, 0, 0]).bend, -8192);
conferir('bend máximo', decodificar([0xE0, 127, 127]).bend, 8191);
conferir('program', parte(decodificar([0xC9, 3]), ['tipo', 'canal', 'd1']), { tipo: 'program', canal: 10, d1: 3 });
conferir('byte de dado sozinho é ignorado', decodificar([48, 54]), null);
conferir('nome C3 = 48', nomeDaNota(48), 'C3');
conferir('nome C5 = 72', nomeDaNota(72), 'C5');

/* ---- mapa.js ---- */
const armazem = { dados: {}, getItem(k) { return this.dados[k] ?? null; }, setItem(k, v) { this.dados[k] = v; } };
const mapa = criarMapa(PADRAO, armazem);
const r = (bytes, t = 0) => mapa.resolver(decodificar(bytes, t));

conferir('tecla 48 → oitava 0', parte(r([0x90, 48, 54]), ['controle', 'nota', 'velocidade', 'ligado', 'oitava', 'base']), { controle: 'tecla', nota: 48, velocidade: 54, ligado: true, oitava: 0, base: 48 });
conferir('tecla 72 → ainda oitava 0', parte(r([0x90, 72, 60]), ['oitava', 'base']), { oitava: 0, base: 48 });
conferir('tecla 36 (oct −) → oitava −1', parte(r([0x90, 36, 60]), ['oitava', 'base']), { oitava: -1, base: 36 });
conferir('tecla 60 cabe na janela 36–60', parte(r([0x90, 60, 60]), ['oitava', 'base']), { oitava: -1, base: 36 });
conferir('tecla 84 (oct +) → oitava +1', parte(r([0x90, 84, 60]), ['oitava', 'base']), { oitava: 1, base: 60 });
conferir('noteOff de tecla', parte(r([0x80, 84, 0]), ['controle', 'ligado']), { controle: 'tecla', ligado: false });

conferir('pad 1 banco A (nota 45)', parte(r([0x99, 45, 100]), ['controle', 'banco', 'indice', 'velocidade', 'ligado']), { controle: 'pad', banco: 'A', indice: 0, velocidade: 100, ligado: true });
conferir('pad 8 banco A (nota 57)', parte(r([0x99, 57, 121]), ['controle', 'banco', 'indice']), { controle: 'pad', banco: 'A', indice: 7 });
conferir('pad desconhecido ch10 → banco B registrado', parte(r([0x99, 60, 90]), ['controle', 'banco', 'indice', 'novo']), { controle: 'pad', banco: 'B', indice: 0, novo: true });
conferir('mesmo pad B de novo → já conhecido', parte(r([0x99, 60, 90]), ['controle', 'banco', 'indice', 'novo']), { controle: 'pad', banco: 'B', indice: 0, novo: undefined });
conferir('banco B guardado no armazém', JSON.parse(armazem.getItem('mpk.mapa')).pads.bancoB, [60]);

conferir('cc 70 → knob 1', parte(r([0xB0, 70, 33]), ['controle', 'indice', 'valor']), { controle: 'knob', indice: 0, valor: 33 });
conferir('cc 77 → knob 8', parte(r([0xB0, 77, 127]), ['controle', 'indice', 'valor']), { controle: 'knob', indice: 7, valor: 127 });
conferir('cc 1 → joystick Y para cima', parte(r([0xB0, 1, 41]), ['controle', 'eixo', 'sentido', 'valor']), { controle: 'joystick', eixo: 'y', sentido: 'cima', valor: 41 });
conferir('cc 2 → joystick Y para baixo', parte(r([0xB0, 2, 77]), ['controle', 'eixo', 'sentido', 'valor']), { controle: 'joystick', eixo: 'y', sentido: 'baixo', valor: 77 });
conferir('pitch bend → joystick X', parte(r([0xE0, 127, 127]), ['controle', 'eixo', 'valor']), { controle: 'joystick', eixo: 'x', valor: 8191 });
conferir('cc ch10 (pads em modo CC) → cc cru', parte(r([0xB9, 20, 127]), ['controle', 'canal', 'cc']), { controle: 'cc', canal: 10, cc: 20 });
conferir('program ch10 (pads em PROG CHANGE)', parte(r([0xC9, 2]), ['controle', 'valor']), { controle: 'program', valor: 2 });
conferir('programa reconhecido', mapa.programa(), 'MinorPads');

// aprender
mapa.aprender('knob', 2);
conferir('aprender ignora nota enquanto espera cc', r([0x90, 50, 10]).controle, 'tecla');
conferir('aprender knob 3 ← cc 20', parte(r([0xB0, 20, 7]), ['controle', 'indice']), { controle: 'aprendido', indice: 2 });
conferir('cc 20 agora é knob 3', parte(r([0xB0, 20, 99]), ['controle', 'indice', 'valor']), { controle: 'knob', indice: 2, valor: 99 });
conferir('aprendido persistiu', JSON.parse(armazem.getItem('mpk.mapa')).knobs.cc[2], 20);
mapa.aprender('pad', 3, 'B');
conferir('aprender pad 4 B ← nota 62', parte(r([0x99, 62, 50]), ['controle', 'indice', 'banco']), { controle: 'aprendido', indice: 3, banco: 'B' });
conferir('nota 62 agora é pad 4 B', parte(r([0x99, 62, 50]), ['controle', 'banco', 'indice']), { controle: 'pad', banco: 'B', indice: 3 });
const mapa2 = criarMapa(PADRAO, armazem);
conferir('mapa recarregado do armazém mantém o aprendido', mapa2.mapa.knobs.cc[2], 20);
mapa.restaurar();
conferir('restaurar volta ao padrão', mapa.mapa.knobs.cc[2], 72);
conferir('restaurar também no armazém', JSON.parse(armazem.getItem('mpk.mapa')).knobs.cc[2], 72);

/* ---- deducao.js ---- */
const ded = criarDeducao({ programa: 'MinorPads', canalPads: 10 });
const m3 = criarMapa(PADRAO);
const alimentar = (bytes, t) => ded.alimentar(m3.resolver(decodificar(bytes, t)));

alimentar([0x90, 36, 60], 0);
conferir('oitava deduzida −1', ded.estado.oitava, -1);
alimentar([0x80, 36, 0], 10);
// arp: 4 Note On a cada 125 ms a 120 bpm = 1/16
for (let i = 0; i < 4; i++) { alimentar([0x90, 60, 80], 1000 + i * 125); alimentar([0x80, 60, 0], 1000 + i * 125 + 60); }
conferir('arp deduzido ligado', ded.estado.arp, true);
conferir('divisão 1/16', ded.estado.divisao, '1/16');
ded.tique(1000 + 3 * 125 + 2500);
conferir('arp apaga no silêncio', ded.estado.arp, false);

for (let i = 0; i < 3; i++) alimentar([0x99, 45, 127], 5000 + i * 300);
conferir('full level com 3 batidas a 127', ded.estado.fullLevel, true);
alimentar([0x99, 47, 90], 6000);
conferir('full level apaga com batida fraca', ded.estado.fullLevel, false);
conferir('banco A deduzido', ded.estado.banco, 'A');
alimentar([0x99, 60, 90], 6100);
conferir('banco B deduzido', ded.estado.banco, 'B');

alimentar([0xB9, 20, 127], 7000);
conferir('modo CC deduzido', ded.estado.cc, true);
alimentar([0x99, 45, 90], 7100);
conferir('modo CC apaga ao voltar nota', ded.estado.cc, false);
alimentar([0xC9, 2], 7200);
conferir('modo PROG CHANGE deduzido', ded.estado.progChange, true);

for (let i = 0; i < 4; i++) alimentar([0x99, 45, 100], 8000 + i * 250);
conferir('note repeat deduzido', ded.estado.noteRepeat, true);
conferir('programa no estado', ded.estado.programa, 'MinorPads');

/* ---- timbres.js ---- */
const { TIMBRES, BANCOS, validar, parametrosIniciais, paraReal, deReal, PARAMETROS } = await import('../timbres.js');
conferir('timbres com nomes únicos', new Set(TIMBRES.map((t) => t.nome)).size, TIMBRES.length);
for (const t of TIMBRES) conferir(`receita válida: ${t.nome}`, validar(t), []);
conferir('receita inválida é pega', validar({ nome: 'x', filtro: { corte: 5, ressonancia: 1, polos: 3 }, envAmp: { a: 0, d: 0, s: 2, r: 0 } }).length > 3, true);
conferir('parâmetros iniciais têm as 8 chaves', Object.keys(parametrosIniciais(TIMBRES[0])).sort(), [...PARAMETROS].sort());
conferir('escala do corte ida e volta', Math.round(paraReal('corte', deReal('corte', 1200))), 1200);
conferir('escala do ataque ida e volta', +paraReal('ataque', deReal('ataque', 0.5)).toFixed(3), 0.5);
conferir('Baixo Moog é mono', TIMBRES[0].mono, true);
conferir('22 timbres em 3 bancos', [TIMBRES.length, BANCOS.length, BANCOS[1].de, BANCOS[2].de], [22, 3, 8, 14]);
conferir('banco de games tem as 8 casas', TIMBRES.slice(14).map((t) => t.nome), ['Ocarina', 'Harpa de fada', 'Flauta SNES', 'Cordas SNES', 'Fanfarra', 'Coral de templo', 'Pulso Game Boy', 'Baixo Mega Drive']);
conferir('eco fora de faixa é pego', validar({ ...TIMBRES[14], nome: 'z', eco: { tempo: 2, realimentacao: 1, nivel: 2 } }).length, 3);
conferir('cada banco tem até 8 casas', BANCOS.every((b, k) => (BANCOS[k + 1]?.de ?? TIMBRES.length) - b.de <= 8), true);
conferir('Sanfona e Pífano no banco 2', [TIMBRES[8].nome, TIMBRES[9].nome], ['Sanfona', 'Pífano']);
conferir('cumbia no banco 2', TIMBRES.slice(10, 14).map((t) => t.nome), ['Acordeón vallenato', 'Gaita colombiana', 'Guitarra chicha', 'Órgão sonidero']);
conferir('Pífano é mono, com sopro e scoop', [TIMBRES[9].mono, TIMBRES[9].ruido?.filtro, TIMBRES[9].envTom?.inicio < 0], [true, 'bandpass', true]);
conferir('ruído fora de faixa é pego', validar({ ...TIMBRES[7], nome: 'x', ruido: { filtro: 'notch', freq: 5, nivel: 2, env: { a: 0, d: 0, s: 0, r: 0 } }, envTom: { inicio: -40, tempo: 0 } }).length, 4);
conferir('ruído e envTom válidos passam', validar({ ...TIMBRES[7], nome: 'y', ruido: { filtro: 'bandpass', freq: 1000, q: 2, acompanhaTeclado: 1, nivel: 0.3, env: { a: 0.01, d: 0.1, s: 0.5, r: 0.1 } }, envTom: { inicio: -40, tempo: 0.07 } }), []);
conferir('Lead 303 é mono com glide', [TIMBRES[4].nome, TIMBRES[4].mono, TIMBRES[4].glide > 0], ['Lead 303', true, true]);

/* ---- kits.js ---- */
const { KITS, validarKit } = await import('../kits.js');
conferir('kits com nomes únicos', new Set(KITS.map((k) => k.nome)).size, KITS.length);
for (const k of KITS) conferir(`kit válido: ${k.nome}`, validarKit(k), []);
conferir('kit inválido é pego', validarKit({ nome: 'x', pecas: [] }).length > 0, true);
conferir('808 tem choke no chimbal fechado', KITS[0].pecas[3].choke && KITS[0].pecas[3].grupo === KITS[0].pecas[4].grupo, true);
conferir('4 kits: 808, 909, Forró e Cumbia', KITS.map((k) => k.nome), ['808', '909', 'Forró', 'Cumbia']);
conferir('Cumbia: guacharaca é raspador e o alegre tapado cala o aberto', [KITS[3].pecas[5].tipo, KITS[3].pecas[4].choke, KITS[3].pecas[4].grupo === KITS[3].pecas[3].grupo], ['raspador', true, true]);
conferir('raspador inválido é pego', validarKit({ nome: 'r', pecas: Array.from({ length: 8 }, (_, i) => ({ nome: 'p' + i, tipo: 'raspador', bp: 10, dentes: 1, duracao: 0, nivel: 1 })) }).length, 8);
conferir('Forró: 8 peças com os tipos novos', KITS[2].pecas.map((p) => p.tipo), ['membrana', 'membrana', 'metal', 'metal', 'membrana', 'chocalho', 'metal', 'chocalho']);
conferir('triângulo fechado cala o aberto', KITS[2].pecas[3].choke && KITS[2].pecas[3].grupo === KITS[2].pecas[2].grupo, true);
conferir('tipos novos fora de faixa são pegos', validarKit({ nome: 't', pecas: [
  { nome: 'E', tipo: 'membrana', freqIni: 50, freqFim: 58, queda: 0.05, decaimento: 0.45, nivel: 1 },
  { nome: 'F', tipo: 'metal', freq: 1750, decaimento: 1.6, nivel: 0.5 },
  { nome: 'G', tipo: 'chocalho', bp: 5000, nivel: 0.6 },
  ...KITS[2].pecas.slice(3),
] }).length, 3);
conferir('909 tem ride e crash', [KITS[1].pecas[6].tipo, KITS[1].pecas[7].tipo], ['ride', 'crash']);

/* ---- estado.js ---- */
const { guardar, carregar, validarEstado, apagar } = await import('../estado.js');
const arm2 = { dados: {}, getItem(k) { return this.dados[k] ?? null; }, setItem(k, v) { this.dados[k] = v; }, removeItem(k) { delete this.dados[k]; } };
conferir('sem nada guardado → null', carregar(arm2), null);
const est = { timbre: 3, kit: 1, parametros: [{ corte: 0.2 }, {}, {}, {}, {}, {}, {}, { volume: 0.9 }], ajustes: [[{ afinacao: 5 }], [{}, { decaimento: 2 }]], ajustesKit: [{ nivel: 0.5 }, {}] };
guardar(arm2, est);
const volta = carregar(arm2);
conferir('timbre e kit voltam', [volta.timbre, volta.kit], [3, 1]);
conferir('parâmetros voltam', [volta.parametros[0].corte, volta.parametros[7].volume, Object.keys(volta.parametros[1]).length], [0.2, 0.9, 0]);
conferir('ajustes voltam com padrão no que faltou', [volta.ajustes[0][0].afinacao, volta.ajustes[0][0].nivel, volta.ajustes[1][1].decaimento, volta.ajustesKit[0].nivel, volta.ajustesKit[1].nivel], [5, 1, 2, 0.5, 1]);
const lixo = validarEstado({ timbre: 99, kit: -1, parametros: 'x', ajustes: [[{ afinacao: 'alto', nivel: 50 }]], ajustesKit: 7 });
conferir('lixo vira padrão', [lixo.timbre, lixo.kit, lixo.parametros.length, lixo.ajustes[0][0].afinacao, lixo.ajustes[0][0].nivel, lixo.ajustesKit.length], [0, 0, 8, 0, 1, 2]);
const b2 = validarEstado({ timbre: 9, kit: 2 }, TIMBRES.length, KITS.length);
const armazem2 = { dados: {}, getItem(k) { return this.dados[k] ?? null; }, setItem(k, v) { this.dados[k] = v; } };
guardar(armazem2, { timbre: 9, kit: 2 }, TIMBRES.length, KITS.length);
conferir('guardar com 10 timbres e 3 kits não zera o banco 2', (() => { const v = carregar(armazem2, TIMBRES.length, KITS.length); return [v.timbre, v.kit]; })(), [9, 2]);
conferir('timbre do banco 2 e kit 3 voltam', [b2.timbre, b2.kit, b2.parametros.length, b2.ajustes.length], [9, 2, 22, 4]);
arm2.setItem('mpk.estado', '{nao e json'); conferir('json quebrado → null', carregar(arm2), null);
apagar(arm2); conferir('apagar limpa', carregar(arm2), null);

/* ---- resultado ---- */
if (falhas.length) {
  console.log(`REPROVADO: ${falhas.length} de ${total} conferências falharam\n`);
  for (const f of falhas) console.log('  ✗ ' + f);
  process.exit(1);
} else {
  console.log(`APROVADO: ${total} conferências, zero falhas`);
}
