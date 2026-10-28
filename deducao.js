// Deduz o estado dos botões locais da MPK (que não mandam MIDI) pelo fluxo de eventos de controle.
// Puro: roda em Node e no navegador.

const DIVISOES = [
  [1, '1/4'], [2 / 3, '1/4T'], [1 / 2, '1/8'], [1 / 3, '1/8T'],
  [1 / 4, '1/16'], [1 / 6, '1/16T'], [1 / 8, '1/32'], [1 / 12, '1/32T'],
];

function regular(tempos) {
  // três últimos intervalos parecidos (±18 %) e curtos: alguém está repetindo por nós
  if (tempos.length < 4) return null;
  const d = [];
  for (let i = tempos.length - 3; i < tempos.length; i++) d.push(tempos[i] - tempos[i - 1]);
  const media = d.reduce((a, b) => a + b, 0) / d.length;
  if (media <= 0 || media > 1500) return null;
  if (d.some((x) => Math.abs(x - media) > media * 0.18)) return null;
  return media;
}

export function criarDeducao(opcoes = {}) {
  const estado = {
    oitava: 0, banco: 'A', fullLevel: false, cc: false, progChange: false,
    arp: false, noteRepeat: false, bpm: opcoes.bpm ?? 120, divisao: null, intervaloArp: null,
    programa: opcoes.programa ?? 'MinorPads',
  };
  const tempos = { tecla: [], pad: [] };
  const velPads = [];
  const SILENCIO = 2000;   // ms sem Note On: arp / note repeat apagam

  function divisaoDe(intervalo) {
    const batida = 60000 / estado.bpm;
    const razao = intervalo / batida;
    let melhor = DIVISOES[0], erro = Infinity;
    for (const d of DIVISOES) { const e = Math.abs(Math.log(razao / d[0])); if (e < erro) { erro = e; melhor = d; } }
    return erro < 0.25 ? melhor[1] : null;
  }

  function marcar(lista, t) {
    lista.push(t);
    if (lista.length > 8) lista.shift();
    return regular(lista);
  }

  /** Alimenta um evento de controle; devolve o estado (mesmo objeto, mutado) e se mudou. */
  function alimentar(ev) {
    if (!ev) return { estado, mudou: false };
    const antes = JSON.stringify(estado);
    const t = ev.t ?? 0;
    switch (ev.controle) {
      case 'tecla':
        estado.oitava = ev.oitava;
        if (ev.ligado) {
          const intervalo = marcar(tempos.tecla, t);
          if (intervalo) { estado.arp = true; estado.intervaloArp = Math.round(intervalo); estado.divisao = divisaoDe(intervalo); }
        }
        break;
      case 'pad':
        estado.banco = ev.banco;
        estado.cc = false; estado.progChange = false;
        if (ev.ligado) {
          velPads.push(ev.velocidade); if (velPads.length > 3) velPads.shift();
          estado.fullLevel = velPads.length === 3 && velPads.every((v) => v === 127);
          const intervalo = marcar(tempos.pad, t);
          if (intervalo) estado.noteRepeat = true;
        }
        break;
      case 'cc':
        if (ev.canal === (opcoes.canalPads ?? 10)) estado.cc = true;
        break;
      case 'program':
        estado.progChange = true;
        break;
      case 'aprendido':
      case 'mapa':
        if (ev.programa) estado.programa = ev.programa;
        break;
      default: break;
    }
    return { estado, mudou: JSON.stringify(estado) !== antes };
  }

  /** Chamar de tempos em tempos com o relógio atual: apaga arp / note repeat no silêncio. */
  function tique(agora) {
    let mudou = false;
    const ultimo = (l) => (l.length ? l[l.length - 1] : -Infinity);
    if (estado.arp && agora - ultimo(tempos.tecla) > SILENCIO) { estado.arp = false; estado.divisao = null; estado.intervaloArp = null; tempos.tecla.length = 0; mudou = true; }
    if (estado.noteRepeat && agora - ultimo(tempos.pad) > SILENCIO) { estado.noteRepeat = false; tempos.pad.length = 0; mudou = true; }
    return mudou;
  }

  return { estado, alimentar, tique, definirBpm(b) { estado.bpm = b; }, definirPrograma(p) { estado.programa = p; } };
}
