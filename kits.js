// Receitas das peças de bateria. Puro: roda em Node (validação) e no navegador (bateria.js).
// Cada peça tem um tipo de síntese e os números da receita; "ajustes" (afinacao, decaimento, tom, nivel)
// são multiplicadores que os knobs mexem na Fase 3.2.

export const TIPOS_PECA = ['bumbo', 'caixa', 'palmas', 'chimbal', 'tom', 'cowbell', 'prato', 'ride', 'crash'];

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
];

// metal do 909: razões um pouco diferentes, mais "ruidoso"
export const METAL_909 = [245, 318, 387, 530, 612, 834];

// frequências das seis quadradas do chimbal/prato do 808 (razões do circuito original)
export const METAL_808 = [205.3, 304.4, 369.6, 522.7, 540, 800];

export function validarKit(kit) {
  const erros = [];
  if (!kit || typeof kit.nome !== 'string') erros.push('kit sem nome');
  if (!Array.isArray(kit?.pecas) || kit.pecas.length !== 8) { erros.push(`${kit?.nome}: precisa de 8 peças`); return erros; }
  const nomes = new Set();
  for (const p of kit.pecas) {
    if (!p.nome) erros.push(`${kit.nome}: peça sem nome`);
    if (nomes.has(p.nome)) erros.push(`${kit.nome}: peça repetida ${p.nome}`); nomes.add(p.nome);
    if (!TIPOS_PECA.includes(p.tipo)) erros.push(`${kit.nome}/${p.nome}: tipo ${p.tipo}`);
    if (typeof p.nivel !== 'number' || p.nivel < 0 || p.nivel > 1.5) erros.push(`${kit.nome}/${p.nome}: nivel`);
    if ('decaimento' in p && !(p.decaimento > 0 && p.decaimento < 10)) erros.push(`${kit.nome}/${p.nome}: decaimento`);
    if (p.choke && !p.grupo) erros.push(`${kit.nome}/${p.nome}: choke sem grupo`);
    if (p.tipo === 'bumbo' || p.tipo === 'tom') { if (!(p.freqIni > p.freqFim && p.freqFim > 20)) erros.push(`${kit.nome}/${p.nome}: freqIni/freqFim`); }
  }
  return erros;
}
