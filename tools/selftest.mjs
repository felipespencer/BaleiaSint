// Selftest sem a controladora: injeta mensagens cruas medidas na MPK mini 3 e confere os eventos.
// Rodar: node tools/selftest.mjs  (sai com 1 se reprovar)
import { decodificar, nomeDaNota } from '../mensagens.js';
import { criarMapa, PADRAO } from '../mapa.js';
import { criarDeducao } from '../deducao.js';
import { forjar, estimarAltura, midiDe, escolherPar, nomeForjado, paraWav, sorteador, fft } from '../forja.js';
import { ESTILOS, resolverEstilo } from '../estilos.js';
import { ONDAS, harmonicos, cicloDaOnda, terreno, esticar, fatiar, notasDoArp, ACORDES, TEXTURAS, gerarTextura, PRESETS_FABRICA, DIVISOES, MODOS_ARP } from '../ondas.js';
import { taxaDaNota, processarCanais, ganhoNormalizar, picosDaOnda, CONTROLES, MAPA_K, deKnob, paraKnob, validarInstrumento, padraoInstrumento, nomeNota, lerTaxa, aparar } from '../sampler-calculos.js';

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
conferir('24 timbres em 4 bancos', [TIMBRES.length, BANCOS.length, BANCOS[1].de, BANCOS[2].de, BANCOS[3].de], [24, 4, 8, 14, 22]);
conferir('samba no banco 4', TIMBRES.slice(22).map((t) => t.nome), ['Cavaquinho', 'Violão de 7']);
conferir('banco de games tem as 8 casas', TIMBRES.slice(14, 22).map((t) => t.nome), ['Ocarina', 'Harpa de fada', 'Flauta SNES', 'Cordas SNES', 'Fanfarra', 'Coral de templo', 'Pulso Game Boy', 'Baixo Mega Drive']);
conferir('eco fora de faixa é pego', validar({ ...TIMBRES[14], nome: 'z', eco: { tempo: 2, realimentacao: 1, nivel: 2 } }).length, 3);
conferir('cada banco tem até 8 casas', BANCOS.every((b, k) => (BANCOS[k + 1]?.de ?? TIMBRES.length) - b.de <= 8), true);
conferir('Sanfona e Pífano no banco 2', [TIMBRES[8].nome, TIMBRES[9].nome], ['Sanfona', 'Pífano']);
conferir('cumbia no banco 2', TIMBRES.slice(10, 14).map((t) => t.nome), ['Acordeón vallenato', 'Gaita colombiana', 'Guitarra chicha', 'Órgão sonidero']);
conferir('Pífano é mono, com sopro e scoop', [TIMBRES[9].mono, TIMBRES[9].ruido?.filtro, TIMBRES[9].envTom?.inicio < 0], [true, 'bandpass', true]);
conferir('ruído fora de faixa é pego', validar({ ...TIMBRES[7], nome: 'x', ruido: { filtro: 'notch', freq: 5, nivel: 2, env: { a: 0, d: 0, s: 0, r: 0 } }, envTom: { inicio: -40, tempo: 0 } }).length, 4);
conferir('ruído e envTom válidos passam', validar({ ...TIMBRES[7], nome: 'y', ruido: { filtro: 'bandpass', freq: 1000, q: 2, acompanhaTeclado: 1, nivel: 0.3, env: { a: 0.01, d: 0.1, s: 0.5, r: 0.1 } }, envTom: { inicio: -40, tempo: 0.07 } }), []);
conferir('Lead 303 é mono com glide', [TIMBRES[4].nome, TIMBRES[4].mono, TIMBRES[4].glide > 0], ['Lead 303', true, true]);

/* ---- kits.js ---- */
const { KITS, validarKit, MONTADO, MONTADO_PADRAO, validarMontado, montarKit } = await import('../kits.js');
conferir('kits com nomes únicos', new Set(KITS.map((k) => k.nome)).size, KITS.length);
for (const k of KITS) conferir(`kit válido: ${k.nome}`, validarKit(k), []);
conferir('kit inválido é pego', validarKit({ nome: 'x', pecas: [] }).length > 0, true);
conferir('808 tem choke no chimbal fechado', KITS[0].pecas[3].choke && KITS[0].pecas[3].grupo === KITS[0].pecas[4].grupo, true);
conferir('6 kits', KITS.map((k) => k.nome), ['808', '909', 'Forró', 'Cumbia', 'Samba', 'Montado']);
conferir('Samba: cuíca é fricção', KITS[4].pecas[7].tipo, 'friccao');
conferir('fricção inválida é pega', validarKit({ nome: 'x', pecas: Array.from({ length: 8 }, (_, i) => ({ nome: `p${i}`, tipo: 'friccao', freqIni: 500, freqFim: 300, queda: 0.1, decaimento: 0.2, bp: 900, nivel: 1 })) }).length, 8);
conferir('Montado de partida válido', validarKit(KITS[MONTADO]), []);
conferir('Montado recusa par inexistente', validarMontado([[99, 0], [0, 99], [MONTADO, 0], [2, 3]]).slice(0, 4), [MONTADO_PADRAO[0], MONTADO_PADRAO[1], MONTADO_PADRAO[2], [2, 3]]);
conferir('Montado de lixo vira partida', validarMontado('x'), MONTADO_PADRAO);
conferir('montar põe a peça escolhida', montarKit([[2, 0], ...MONTADO_PADRAO.slice(1)]).pecas[0].nome, 'Zabumba');
montarKit(MONTADO_PADRAO);
conferir('Montado aceita peça repetida', validarKit(montarKit(Array(8).fill([0, 0]))), []);
montarKit(MONTADO_PADRAO);
conferir('estilos resolvem timbre e kit', ESTILOS.every((e) => resolverEstilo(e, TIMBRES, KITS)), true);
conferir('estilo inexistente é null', resolverEstilo({ timbre: 'x', kit: 'y' }, TIMBRES, KITS), null);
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
conferir('timbre do banco 2 e kit 3 voltam', [b2.timbre, b2.kit, b2.parametros.length, b2.ajustes.length], [9, 2, 24, 6]);
arm2.setItem('mpk.estado', '{nao e json'); conferir('json quebrado → null', carregar(arm2), null);
apagar(arm2); conferir('apagar limpa', carregar(arm2), null);

/* ---- sampler-calculos.js ---- */
{
  const perto = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
  conferir('ROOT toca na altura original', taxaDaNota(60, { root: 60 }), 1);
  conferir('uma oitava acima dobra', taxaDaNota(72, { root: 60 }), 2);
  conferir('7 semitons', perto(taxaDaNota(67, { root: 60 }), 1.4983070768766815), true);
  conferir('OCT e PITCH somam', taxaDaNota(60, { root: 60, oct: -1, pitch: 12 }), 1);
  const canais = [Float32Array.from([0, 0.5, -0.25]), Float32Array.from([0.1, 0.2, 0.3])];
  const norm = processarCanais(canais, { norm: true });
  conferir('NORM leva o pico a −1 dBFS', perto(Math.max(...norm.flatMap((c) => [...c].map(Math.abs))), 10 ** (-1 / 20), 1e-5), true);
  conferir('NORM mantém a proporção', perto(norm[0][2] / norm[0][1], -0.5, 1e-5), true);
  conferir('som mudo não explode', ganhoNormalizar([new Float32Array(4)]), 1);
  conferir('REVERSE inverte', [...processarCanais([Float32Array.from([1, 2, 3])], { reverso: true })[0]], [3, 2, 1]);
  conferir('o original não muda', [...canais[0]], [0, 0.5, -0.25]);
  conferir('picos da onda', picosDaOnda(Float32Array.from([0.5, -0.5, 1, 0]), 2), [[-0.5, 0.5], [0, 1]]);
  for (const k of MAPA_K) {
    const c = CONTROLES[k];
    conferir(`curva ${k}: pontas`, [perto(deKnob(k, 0), c.min, 1e-6), perto(deKnob(k, 127), c.max, 1e-3)], [true, true]);
    conferir(`curva ${k}: ida e volta`, paraKnob(k, deKnob(k, 64)), 64);
  }
  conferir('K1 a K8 na ordem da faixa NA MPK', MAPA_K, ['ataque', 'decaimento', 'sustain', 'release', 'corte', 'drive', 'delay', 'reverb']);
  conferir('PITCH é inteiro', Number.isInteger(deKnob('pitch', 63)), true);
  const p = validarInstrumento({ ataque: 99, sustain: 0.5, loop: 'sim', filtro: 'XX', root: 200, oct: 9, somId: -3, reverso: true });
  conferir('lixo do instrumento vira padrão', [p.ataque, p.sustain, p.loop, p.filtro, p.root, p.oct, p.somId, p.reverso], [0.005, 0.5, false, 'LP', 60, 0, null, true]);
  conferir('validar aceita nada', validarInstrumento(null), padraoInstrumento());
  const ap = aparar(Float32Array.from({ length: 48000 }, (_, i) => (i < 24000 ? 0.1 : 0)), 48000);
  conferir('som de partida: corta o fim mudo', ap.length, 24000 + 480);
  conferir('som de partida: normaliza', perto(ap[0], 10 ** (-1 / 20), 1e-5), true);
  conferir('semeado é guardado', [validarInstrumento({ semeado: true }).semeado, padraoInstrumento().semeado], [true, false]);
  conferir('nome da nota', [nomeNota(60), nomeNota(48), nomeNota(61)], ['C4', 'C3', 'C#4']);
  // cabeçalhos mínimos de cada formato
  const wav = new Uint8Array(44); wav.set([...'RIFF'].map((x) => x.charCodeAt(0)), 0); wav.set([...'WAVEfmt '].map((x) => x.charCodeAt(0)), 8);
  new DataView(wav.buffer).setUint32(16, 16, true); new DataView(wav.buffer).setUint32(24, 22050, true);
  conferir('taxa do WAV', lerTaxa(wav), 22050);
  const flac = new Uint8Array(42); flac.set([...'fLaC'].map((x) => x.charCodeAt(0)), 0); flac.set([0x0a, 0xc4, 0x42], 18);
  conferir('taxa do FLAC', lerTaxa(flac), 44100);
  const ogg = new Uint8Array(64); ogg.set([...'OggS'].map((x) => x.charCodeAt(0)), 0); ogg.set([1, ...[...'vorbis'].map((x) => x.charCodeAt(0))], 28);
  new DataView(ogg.buffer).setUint32(40, 48000, true);
  conferir('taxa do OGG', lerTaxa(ogg), 48000);
  const mp3 = new Uint8Array(16); mp3.set([0xff, 0xfb, 0x90, 0x00], 4);
  conferir('taxa do MP3', lerTaxa(mp3), 44100);
  conferir('taxa de lixo é null', lerTaxa(new Uint8Array(32)), null);
}

/* ---- forja.js ---- */
{
  const R = 48000;
  const tom = (hz, seg, nivel = 0.5, queda = 0) => Float32Array.from({ length: Math.floor(R * seg) }, (_, i) => nivel * Math.sin((2 * Math.PI * hz * i) / R) * Math.exp(-queda * i / R));
  const serra = (hz, seg) => Float32Array.from({ length: Math.floor(R * seg) }, (_, i) => 0.4 * (2 * ((hz * i / R) % 1) - 1));
  const rngR = sorteador(5), ruido = Float32Array.from({ length: R }, () => (rngR() * 2 - 1) * 0.5);
  const cents = (f, m) => Math.abs(1200 * Math.log2(f / (440 * 2 ** ((m - 69) / 12))));
  conferir('FFT ida e volta', (() => { const re = Float64Array.from([1, 2, 3, 4, 0, 0, 0, 0]), im = new Float64Array(8); fft(re, im); fft(re, im, true); return [...re].map((x) => +x.toFixed(9)); })(), [1, 2, 3, 4, 0, 0, 0, 0]);
  conferir('altura do seno', cents(estimarAltura(tom(261.63, 1), R), 60) < 5, true);
  conferir('altura da serra não erra a oitava', cents(estimarAltura(serra(220, 1), R), 57) < 5, true);
  conferir('altura grave', cents(estimarAltura(tom(65.41, 1), R), 36) < 10, true);
  conferir('ruído não tem altura', estimarAltura(ruido, R), null);
  conferir('silêncio não tem altura', estimarAltura(new Float32Array(R), R), null);
  conferir('nota mais próxima', [midiDe(261.63), midiDe(270), midiDe(440)], [60, 61, 69]);

  const energiaEm = (c, ini, hz) => { let re = 0, im = 0; const n = 8192; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); re += c[ini + i] * w * Math.cos((2 * Math.PI * hz * i) / R); im += c[ini + i] * w * Math.sin((2 * Math.PI * hz * i) / R); } return Math.hypot(re, im); };
  // A em 262 Hz; B com altura 440, que a forja leva a 523 (a mesma nota de A, uma oitava acima)
  const A = tom(261.63, 2), B = tom(440, 2);
  const f1 = await forjar(A, B, { taxa: R, semente: 7 });
  const p = f1.amostras.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  conferir('pico em −1 dBFS', Math.abs(20 * Math.log10(p) + 1) < 0.01, true);
  conferir('sem NaN', f1.amostras.every(Number.isFinite), true);
  conferir('duração do mais longo', Math.abs(f1.amostras.length - R * 2) < R * 0.01, true);
  conferir('root vem de A', f1.root, 60);
  const iniA = energiaEm(f1.amostras, 200, 261.63), iniB = energiaEm(f1.amostras, 200, 523.25), fimA = energiaEm(f1.amostras, R + 12000, 261.63), fimB = energiaEm(f1.amostras, R + 12000, 523.25);
  conferir('começa mais A do que B', iniA > iniB * 2, true);
  conferir('termina mais B do que A', fimB > fimA * 2, true);
  conferir('B foi afinado com A', energiaEm(f1.amostras, R + 12000, 523.25) > energiaEm(f1.amostras, R + 12000, 440) * 5, true);
  const f2 = await forjar(A, B, { taxa: R, semente: 7 }), f3 = await forjar(A, B, { taxa: R, semente: 8 });
  conferir('mesma semente, mesmo som', f1.amostras.every((x, i) => x === f2.amostras[i]), true);
  conferir('outra semente, outro som', f1.amostras.some((x, i) => Math.abs(x - f3.amostras[i]) > 1e-3), true);
  const desafinado = await forjar(tom(270, 1), serra(110, 1), { taxa: R, semente: 3 });
  conferir('afinado na nota mais próxima', [desafinado.root, cents(estimarAltura(desafinado.amostras, R), desafinado.root) < 10], [61, true]);
  const semAltura = await forjar(ruido, ruido, { taxa: R, semente: 2 });
  conferir('ruído não ganha root', semAltura.root, null);
  conferir('limite de 8 s', (await forjar(tom(200, 12), tom(300, 12), { taxa: R, semente: 2 })).amostras.length, R * 8);
  const caos = await forjar(A, B, { taxa: R, semente: 7, caos: true });
  conferir('CHAOS é outro som', [caos.amostras.every(Number.isFinite), f1.amostras.slice(0, caos.amostras.length).some((x, i) => Math.abs(x - caos.amostras[i]) > 1e-3)], [true, true]);
  const so = await forjar(serra(220, 1), serra(220, 1), { taxa: R, semente: 2, mesmo: true });
  conferir('um som só funde com ele mesmo', [so.amostras.length > 0, so.root], [true, 57]);
  let erro = ''; try { await forjar(new Float32Array(R), new Float32Array(R), { taxa: R }); } catch (e) { erro = e.message; }
  conferir('mudos dão erro legível', erro, 'os dois sons estão mudos');
  let cedeu = 0; await forjar(A, B, { taxa: R, semente: 1, ceder: async () => { cedeu++; } });
  conferir('a forja cede a vez à página', cedeu > 0, true);

  const r0 = sorteador(1);
  conferir('sem som não há par', escolherPar([], null, false, r0), null);
  conferir('um som só faz par com ele', escolherPar([4], 4, false, r0), [4, 4]);
  conferir('MOD usa o carregado', Array.from({ length: 20 }, () => escolherPar([1, 2, 3], 2, true, r0)).every(([a, b]) => a === 2 && b !== 2), true);
  conferir('sem MOD, dois diferentes', Array.from({ length: 20 }, () => escolherPar([1, 2, 3], 2, false, r0)).every(([a, b]) => a !== b), true);
  conferir('MOD sem som carregado sorteia', escolherPar([1, 2], null, true, r0).length, 2);
  conferir('nome do forjado', nomeForjado('toy_piano.wav', 'um_nome_muito_grande_mesmo.flac'), 'toy_piano + um_nome_muito_gra…');
  const w = paraWav(Float32Array.from([0, 1, -1]), R), dv = new DataView(w);
  conferir('WAV do forjado', [w.byteLength, lerTaxa(new Uint8Array(w)), dv.getInt16(46, true), dv.getInt16(48, true)], [50, R, 32767, -32767]);
}

/* ---- ondas.js ---- */
{
  conferir('12 ondas', ONDAS.length, 12);
  for (let i = 0; i < ONDAS.length; i++) {
    const c = [cicloDaOnda(i, 0, 0.5), cicloDaOnda(i, 1, 0.5)];
    conferir(`${ONDAS[i].nome}: ciclo válido`, c.every((x) => x.every(Number.isFinite) && x.some((v) => Math.abs(v) > 0.5)), true);
    conferir(`${ONDAS[i].nome}: terreno válido`, Object.values(terreno(i, 0.5, 0.5)).every((d) => d.length > 0 && !d.includes('NaN')), true);
  }
  const distintos = new Set(ONDAS.map((_, i) => [...cicloDaOnda(i, 0.5, 0.5)].map((x) => x.toFixed(2)).join()));
  conferir('as ondas são diferentes entre si', distintos.size, 12);
  conferir('POSITION muda o timbre', [...harmonicos(1, 0, 0.5).im].some((x, i) => Math.abs(x - harmonicos(1, 1, 0.5).im[i]) > 0.01), true);
  conferir('PW muda o PULSO', [...harmonicos(2, 0.5, 0.1).im].some((x, i) => Math.abs(x - harmonicos(2, 0.5, 0.5).im[i]) > 0.01), true);

  const R = 48000, tom = Float32Array.from({ length: R }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / R) * 0.5);
  const e2 = esticar([tom], 2)[0];
  conferir('STRETCH dobra a duração', e2.length, R * 2);
  conferir('STRETCH mantém a altura', Math.abs(1200 * Math.log2(estimarAltura(e2.subarray(R / 2, R + R / 2), R) / 440)) < 15, true);
  conferir('STRETCH sem NaN', e2.every(Number.isFinite), true);
  conferir('fator 1 não copia', esticar([tom], 1)[0] === tom, true);
  conferir('processar com estica', processarCanais([tom], { estica: 2 })[0].length, R * 2);

  const batidas = new Float32Array(R * 2); for (let k = 0; k < 8; k++) for (let i = 0; i < 2000; i++) batidas[k * 12000 + i] = Math.sin(i * 0.2) * Math.exp(-i / 500) * (k % 2 ? 0.7 : 1);
  const cortes = fatiar(batidas, R);
  conferir('Chop acha as 8 batidas', cortes.every((c, k) => Math.abs(c - k * 12000) < 960), true);
  conferir('Chop sem ataques faz fatias iguais', fatiar(tom, R), Array.from({ length: 8 }, (_, i) => i * 6000));
  conferir('Chop de silêncio', fatiar(new Float32Array(800), R).length, 8);

  conferir('arp sobe', notasDoArp([64, 60, 67], 'SOBE', 1), [60, 64, 67]);
  conferir('arp desce', notasDoArp([60, 64], 'DESCE', 2), [76, 72, 64, 60]);
  conferir('arp sobe e desce não repete as pontas', notasDoArp([60, 64, 67], 'SOBE E DESCE', 1), [60, 64, 67, 64]);
  conferir('arp na ordem tocada', notasDoArp([67, 60], 'ORDEM', 1), [67, 60]);
  conferir('arp sorteio tem as mesmas notas', notasDoArp([60, 64, 67], 'SORTEIO', 1, sorteador(3)).sort((a, b) => a - b), [60, 64, 67]);
  conferir('arp vazio', notasDoArp([], 'SOBE', 3), []);
  conferir('modos e divisões', [MODOS_ARP.length, DIVISOES['1/16']], [5, 4]);
  conferir('acordes começam na nota tocada', Object.values(ACORDES).every((a) => a[0] === 0), true);
  conferir('o primeiro acorde da lista é o maior', Object.keys(ACORDES)[0], 'MAIOR');
  conferir('todo acorde é aceito ao guardar', Object.keys(ACORDES).every((t) => validarInstrumento({ chord: { on: true, tipo: t } }).chord.tipo === t), true);
  for (const t of TEXTURAS) { const x = gerarTextura(t, 8000); conferir(`textura ${t}`, [x.every(Number.isFinite), x.some((v) => Math.abs(v) > 0.1)], [true, true]); }

  for (const pr of PRESETS_FABRICA) conferir(`preset ${pr.nome} é válido`, JSON.stringify(validarInstrumento({ ...padraoInstrumento(), ...pr.v }).oscs) === JSON.stringify(pr.v.oscs ?? padraoInstrumento().oscs), true);
  const lixo = validarInstrumento({ oscs: [{ onda: 99, unison: 2.5, nivel: 9 }, 'x', null], fx: { delay: { tempo: 50 }, comp: 3 }, arp: { passos: [1, 2], div: 'X', bpm: 9000, oct: 2 }, eq: { grave: 40 }, envS: { a: -1 }, textura: { nome: 'NADA' } });
  conferir('lixo aninhado vira padrão', [lixo.oscs[0].onda, lixo.oscs[0].unison, lixo.oscs[0].nivel, lixo.oscs[1].onda, lixo.fx.delay.tempo, lixo.fx.comp.razao, lixo.arp.passos.length, lixo.arp.div, lixo.arp.bpm, lixo.arp.oct, lixo.eq.grave, lixo.envS.a, lixo.textura], [0, 1, 0.8, 1, 0.32, 3, 16, '1/16', 120, 2, 0, 0.01, null]);
  const guardado = padraoInstrumento(); guardado.oscs[1].on = true; guardado.fx.chorus.on = true; guardado.arp.passos[3] = 0; guardado.textura = { nome: 'MAR', nivel: 0.3 };
  conferir('ida e volta do estado inteiro', JSON.stringify(validarInstrumento(JSON.parse(JSON.stringify(guardado)))), JSON.stringify(guardado));
}

/* ---- resultado ---- */
if (falhas.length) {
  console.log(`REPROVADO: ${falhas.length} de ${total} conferências falharam\n`);
  for (const f of falhas) console.log('  ✗ ' + f);
  process.exit(1);
} else {
  console.log(`APROVADO: ${total} conferências, zero falhas`);
}
