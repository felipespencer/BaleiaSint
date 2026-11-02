// Receitas das peças de bateria. Puro: roda em Node (validação) e no navegador (bateria.js).
// Cada peça tem um tipo de síntese e os números da receita; "ajustes" (afinacao, decaimento, tom, nivel)
// são multiplicadores que os knobs mexem na Fase 3.2.

export const TIPOS_PECA = ['bumbo', 'caixa', 'palmas', 'chimbal', 'tom', 'cowbell', 'prato', 'ride', 'crash', 'membrana', 'metal', 'chocalho', 'raspador', 'friccao'];

export const KITS = [
  {
    nome: '808',
    descricao: 'TR-808: bumbo com queda longa, caixa de dois tons, chimbal de seis quadradas, cowbell',
    pecas: [
      { nome: 'Bumbo', tipo: 'bumbo', freqIni: 160, freqFim: 48, queda: 0.06, decaimento: 0.55, clique: 0.35, saturacao: 0.35, nivel: 1 },
      { nome: 'Caixa', tipo: 'caixa', tons: [180, 330], decTons: 0.12, ruidoHp: 1000, decRuido: 0.2, mixRuido: 0.6, nivel: 0.8 },
      { nome: 'Palmas', tipo: 'palmas', freq: 1200, q: 1.5, rajadas: 3, espaco: 0.012, decRajada: 0.008, cauda: 0.15, nivel: 0.7 },
      { nome: 'Chimbal F', tipo: 'chimbal', decaimento: 0.06, grupo: 'chimbal', choke: true, nivel: 0.8 },
      { nome: 'Chimbal A', tipo: 'chimbal', decaimento: 0.65, grupo: 'chimbal', nivel: 0.5 },
      { nome: 'Tom', tipo: 'tom', freqIni: 150, freqFim: 80, queda: 0.08, decaimento: 0.28, nivel: 0.85 },
      { nome: 'Cowbell', tipo: 'cowbell', freqs: [587, 845], bp: 700, q: 3, decaimento: 0.3, nivel: 0.5 },
      { nome: 'Prato', tipo: 'prato', bp: 8000, decaimento: 2.2, nivel: 0.4 },
    ],
  },
  {
    nome: '909',
    descricao: 'TR-909: bumbo curto com estalo, caixa de ruído, chimbais com ruído, ride e crash',
    pecas: [
      { nome: 'Bumbo', tipo: 'bumbo', freqIni: 200, freqFim: 50, queda: 0.04, decaimento: 0.3, clique: 0.8, cliqueHp: 2000, saturacao: 0.6, nivel: 1 },
      { nome: 'Caixa', tipo: 'caixa', tons: [200, 280], decTons: 0.08, ruidoHp: 800, decRuido: 0.25, mixRuido: 0.75, nivel: 0.85 },
      { nome: 'Palmas', tipo: 'palmas', freq: 1100, q: 1.2, rajadas: 4, espaco: 0.011, decRajada: 0.008, cauda: 0.25, nivel: 0.7 },
      { nome: 'Chimbal F', tipo: 'chimbal', decaimento: 0.08, ruido: 0.6, grupo: 'chimbal', choke: true, nivel: 0.8 },
      { nome: 'Chimbal A', tipo: 'chimbal', decaimento: 0.45, ruido: 0.6, grupo: 'chimbal', nivel: 0.5 },
      { nome: 'Tom', tipo: 'tom', freqIni: 180, freqFim: 90, queda: 0.07, decaimento: 0.3, nivel: 0.85 },
      { nome: 'Ride', tipo: 'ride', bp: 6000, decaimento: 1.7, ping: 1800, nivel: 0.45 },
      { nome: 'Crash', tipo: 'crash', bp: 5000, decaimento: 3.6, nivel: 0.45 },
    ],
  },
  {
    nome: 'Forró',
    descricao: 'trio pé-de-serra: zabumba (pele e bacalhau), triângulo aberto e fechado, pandeiro, agogô e ganzá',
    pecas: [
      { nome: 'Zabumba', tipo: 'membrana', freqIni: 110, freqFim: 58, queda: 0.05, decaimento: 0.45, pele: 0.3, clique: 0.25, saturacao: true, nivel: 1 },
      { nome: 'Bacalhau', tipo: 'membrana', freqIni: 420, freqFim: 300, queda: 0.02, decaimento: 0.07, pele: 0.5, clique: 0.9, cliqueHp: 2500, nivel: 0.75 },
      { nome: 'Triângulo A', tipo: 'metal', freq: 1750, parciais: [1, 1.62, 2.76, 4.1, 5.4], decaimento: 1.6, brilho: 6000, grupo: 'triangulo', nivel: 0.5 },
      { nome: 'Triângulo F', tipo: 'metal', freq: 1750, parciais: [1, 1.62, 2.76, 4.1, 5.4], decaimento: 0.12, brilho: 5000, grupo: 'triangulo', choke: true, nivel: 0.55 },
      { nome: 'Pandeiro', tipo: 'membrana', freqIni: 190, freqFim: 115, queda: 0.04, decaimento: 0.22, pele: 0.35, clique: 0.3, cliqueHp: 5000, nivel: 0.85 },
      { nome: 'Platinelas', tipo: 'chocalho', bp: 6500, q: 1.2, ataque: 0.002, decaimento: 0.14, duplo: 0.03, nivel: 0.45 },
      { nome: 'Agogô', tipo: 'metal', freq: 820, parciais: [1, 2.4, 4.1], decaimento: 0.4, brilho: 2500, nivel: 0.55 },
      { nome: 'Ganzá', tipo: 'chocalho', bp: 5000, q: 1.5, ataque: 0.012, decaimento: 0.11, duplo: 0.055, nivel: 0.6 },
    ],
  },
  {
    nome: 'Cumbia',
    descricao: 'conjunto de cumbia: tambora e aro, llamador, alegre aberto e tapado, guacharaca, maracón e campana',
    pecas: [
      { nome: 'Tambora', tipo: 'membrana', freqIni: 125, freqFim: 72, queda: 0.05, decaimento: 0.38, pele: 0.28, clique: 0.2, saturacao: true, nivel: 1 },
      { nome: 'Aro', tipo: 'membrana', freqIni: 1100, freqFim: 780, queda: 0.008, decaimento: 0.035, clique: 1, cliqueHp: 3000, saturacao: true, nivel: 1 },
      { nome: 'Llamador', tipo: 'membrana', freqIni: 300, freqFim: 205, queda: 0.025, decaimento: 0.13, pele: 0.4, clique: 0.35, saturacao: true, nivel: 0.8 },
      { nome: 'Alegre A', tipo: 'membrana', freqIni: 420, freqFim: 275, queda: 0.03, decaimento: 0.3, pele: 0.35, clique: 0.3, grupo: 'alegre', saturacao: true, nivel: 0.85 },
      { nome: 'Alegre T', tipo: 'membrana', freqIni: 560, freqFim: 340, queda: 0.012, decaimento: 0.06, pele: 0.6, clique: 0.75, cliqueHp: 2200, grupo: 'alegre', choke: true, saturacao: true, nivel: 1 },
      { nome: 'Guacharaca', tipo: 'raspador', bp: 3400, q: 2.5, dentes: 9, duracao: 0.16, nivel: 0.7 },
      { nome: 'Maracón', tipo: 'chocalho', bp: 3800, q: 1.1, ataque: 0.014, decaimento: 0.16, nivel: 0.6 },
      { nome: 'Campana', tipo: 'metal', freq: 1040, parciais: [1, 1.48, 2.6], decaimento: 0.28, brilho: 2400, nivel: 0.65 },
    ],
  },
  {
    nome: 'Samba',
    descricao: 'roda de samba: surdos de marcação e resposta, caixa, repique, tamborim, pandeiro, agogô e cuíca',
    pecas: [
      { nome: 'Surdo', tipo: 'membrana', freqIni: 78, freqFim: 46, queda: 0.07, decaimento: 0.8, pele: 0.22, clique: 0.12, saturacao: true, nivel: 1 },
      { nome: 'Surdo resposta', tipo: 'membrana', freqIni: 105, freqFim: 64, queda: 0.06, decaimento: 0.55, pele: 0.25, clique: 0.15, saturacao: true, nivel: 0.9 },
      { nome: 'Caixa', tipo: 'caixa', tons: [210, 340], decTons: 0.06, ruidoHp: 2400, decRuido: 0.11, mixRuido: 0.8, nivel: 0.95 },
      { nome: 'Repique', tipo: 'membrana', freqIni: 420, freqFim: 290, queda: 0.025, decaimento: 0.14, pele: 0.45, clique: 0.6, cliqueHp: 3000, nivel: 1.45 },
      { nome: 'Tamborim', tipo: 'membrana', freqIni: 780, freqFim: 620, queda: 0.012, decaimento: 0.05, pele: 0.5, clique: 0.9, cliqueHp: 4000, nivel: 1.45 },
      { nome: 'Pandeiro', tipo: 'membrana', freqIni: 200, freqFim: 125, queda: 0.03, decaimento: 0.2, pele: 0.4, clique: 0.35, cliqueHp: 5500, nivel: 1.45 },
      { nome: 'Agogô', tipo: 'metal', freq: 920, parciais: [1, 2.3, 3.9], decaimento: 0.32, brilho: 2800, nivel: 0.75 },
      { nome: 'Cuíca', tipo: 'friccao', freqIni: 340, freqFim: 760, queda: 0.09, bp: 900, q: 5, decaimento: 0.28, nivel: 0.8 },
    ],
  },
  {
    nome: 'Montado',
    descricao: 'o seu kit: cada pad toca a peça que você escolher, de qualquer kit',
    pecas: [],
  },
];

// metal do 909: razões um pouco diferentes, mais "ruidoso"
export const METAL_909 = [245, 318, 387, 530, 612, 834];

// frequências das seis quadradas do chimbal/prato do 808 (razões do circuito original)
export const METAL_808 = [205.3, 304.4, 369.6, 522.7, 540, 800];

/** A peça de cada pad do kit Montado, como [kit, peça]. Partida: um pouco de cada estilo. */
export const MONTADO_PADRAO = [[0, 0], [1, 1], [0, 3], [0, 4], [2, 4], [2, 2], [4, 6], [4, 7]];
const INDICE_MONTADO = KITS.findIndex((k) => k.nome === 'Montado');
export const MONTADO = INDICE_MONTADO;

/** Só aceita pares que existem; o que não existe volta à peça de partida. Nunca aponta para o próprio Montado. */
export function validarMontado(m) {
  return MONTADO_PADRAO.map((padrao, i) => {
    const par = Array.isArray(m) ? m[i] : null;
    return Array.isArray(par) && par[0] !== INDICE_MONTADO && KITS[par[0]]?.pecas[par[1]] ? [par[0], par[1]] : padrao;
  });
}

/** Põe as peças escolhidas no kit Montado. */
export function montarKit(m) {
  KITS[INDICE_MONTADO].pecas = validarMontado(m).map(([k, p]) => ({ ...KITS[k].pecas[p] }));
  return KITS[INDICE_MONTADO];
}
montarKit(MONTADO_PADRAO);

export function validarKit(kit) {
  const erros = [];
  if (!kit || typeof kit.nome !== 'string') erros.push('kit sem nome');
  if (!Array.isArray(kit?.pecas) || kit.pecas.length !== 8) { erros.push(`${kit?.nome}: precisa de 8 peças`); return erros; }
  const nomes = new Set();
  for (const p of kit.pecas) {
    if (!p.nome) erros.push(`${kit.nome}: peça sem nome`);
    if (kit.nome !== 'Montado' && nomes.has(p.nome)) erros.push(`${kit.nome}: peça repetida ${p.nome}`); nomes.add(p.nome);
    if (!TIPOS_PECA.includes(p.tipo)) erros.push(`${kit.nome}/${p.nome}: tipo ${p.tipo}`);
    if (typeof p.nivel !== 'number' || p.nivel < 0 || p.nivel > 1.5) erros.push(`${kit.nome}/${p.nome}: nivel`);
    if ('decaimento' in p && !(p.decaimento > 0 && p.decaimento < 10)) erros.push(`${kit.nome}/${p.nome}: decaimento`);
    if (p.choke && !p.grupo) erros.push(`${kit.nome}/${p.nome}: choke sem grupo`);
    if (p.tipo === 'bumbo' || p.tipo === 'tom' || p.tipo === 'membrana') { if (!(p.freqIni > p.freqFim && p.freqFim > 20)) erros.push(`${kit.nome}/${p.nome}: freqIni/freqFim`); }
    if (p.tipo === 'membrana' && !(p.queda > 0 && p.decaimento > 0)) erros.push(`${kit.nome}/${p.nome}: membrana precisa de queda e decaimento`);
    if (p.tipo === 'metal') {
      if (!Array.isArray(p.parciais) || p.parciais.length < 1 || p.parciais.length > 8 || p.parciais.some((r) => !(r >= 1))) erros.push(`${kit.nome}/${p.nome}: parciais (1..8 razões ≥ 1)`);
      if (!(p.freq >= 50 && p.freq <= 8000)) erros.push(`${kit.nome}/${p.nome}: freq 50..8000`);
      if (!(p.decaimento > 0)) erros.push(`${kit.nome}/${p.nome}: metal precisa de decaimento`);
    }
    if (p.tipo === 'raspador' && !(p.dentes >= 2 && p.duracao > 0 && p.bp > 20)) erros.push(`${kit.nome}/${p.nome}: raspador precisa de dentes, duracao e bp`);
    if (p.tipo === 'friccao' && !(p.freqFim > p.freqIni && p.queda > 0 && p.decaimento > 0 && p.bp > 20)) erros.push(`${kit.nome}/${p.nome}: friccao precisa subir, de queda, decaimento e bp`);
    if (p.tipo === 'chocalho' && !(p.decaimento > 0 && p.bp > 20)) erros.push(`${kit.nome}/${p.nome}: chocalho precisa de decaimento e bp`);
  }
  return erros;
}
