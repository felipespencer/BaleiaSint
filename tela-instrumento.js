// Tela do instrumento: a maquete aprovada, ligada ao motor. Sampler, osciladores, chop, efeitos, arpejador e painéis.
import { CHAVE_INSTRUMENTO, FILTROS, MAPA_K, aparar, deKnob, nomeNota, padraoInstrumento, paraKnob, picosDaOnda, processarCanais, textoDe, validarInstrumento } from './sampler-calculos.js';
import { apagar, guardarForjado, importar, ler, listar } from './biblioteca.js';
import { criarMotor } from './som.js';
import { BANCOS, TIMBRES } from './timbres.js';
import { escolherPar, forjar, nomeForjado, paraMono, paraWav, sorteador } from './forja.js';
import { ACORDES, DIVISOES, MODOS_ARP, ONDAS, PRESETS_FABRICA, TEXTURAS, fatiar, gerarTextura, notasDoArp, terreno } from './ondas.js';

const ROTULO_K = { ataque: 'ATTACK', decaimento: 'DECAY', sustain: 'SUSTAIN', release: 'RELEASE', corte: 'CUTOFF', drive: 'DRIVE', delay: 'DELAY', reverb: 'REVERB' };
const PRETAS = [1, 3, 6, 8, 10, 13, 15, 18, 20, 22], BRANCAS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
const INICIO_GIRO = -135, ARCO_GIRO = 270;
const CHAVE_PRESETS = 'mpk.instrumento.presets';

/* ---------- arte: baleia saltando sob a lua, pintada em pixels ---------- */
const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const BALEIA = [
  '...................................##..##',
  '....................................####.',
  '......########.......................##..',
  '....############....................##...',
  '..################.................###...',
  '.###################..............####...',
  '#####w################..........#####....',
  '######################################...',
  '######################################...',
  'oooo##############################.......',
  '.ooooooo#####################............',
  '..oooooooooo##..#########................',
  '....ooooooo......####....................',
  '.................##......................',
];
const CORES = { ceu1: '#0a1436', ceu2: '#16235a', ceu3: '#2a3a84', mar1: '#1b63b8', mar2: '#124a94', mar3: '#0c3470', mar4: '#07224e', brilho: '#9fd8ff', lua: '#fff4c4', lua2: '#ffd96b', estrela: '#e8ecff', rocha1: '#3b4250', rocha2: '#262b36', musgo: '#3f8f3a', baleia: '#7fa6c9', barriga: '#eef6fb', branco: '#ffffff' };

function cenaSvg() {
  const L = 120, A = 188, g = Array.from({ length: A }, () => new Array(L).fill(null));
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const r = hash(x, y); let c;
    if (y < 76) {
      const f = y / 76 + (r - 0.5) * 0.16;
      c = f < 0.42 ? 'ceu1' : f < 0.76 ? 'ceu2' : 'ceu3';
      if (r > 0.988 && y < 62) c = 'estrela';
    } else {
      const q = (y - 76 + Math.sin(x * 0.32 + y * 0.9) * 1.6) / 112;
      c = q < 0.14 ? 'mar1' : q < 0.4 ? 'mar2' : q < 0.7 ? 'mar3' : 'mar4';
      if ((y - 76) % 7 === 0 && hash(Math.floor(x / 5), y) > 0.62) c = 'brilho';
      if (Math.abs(x - 60) < 9 - (y - 76) * 0.05 && y % 3 === 0 && r > 0.46) c = 'brilho';
    }
    g[y][x] = c;
  }
  for (let y = 0; y < 60; y++) for (let x = 0; x < L; x++) {
    if (Math.hypot(x - 60, y - 38) < 12) g[y][x] = hash(x, y) > 0.86 || x - 60 + (y - 38) > 12 ? 'lua2' : 'lua';
  }
  // a cena tem 77 pontos livres entre as rochas: o corpo perde 6 colunas para o desenho inteiro caber
  BALEIA.map((l) => l.slice(0, 14) + l.slice(20)).forEach((linha, y) => [...linha].forEach((ch, x) => {
    if (ch === '.') return;
    const nome = ch === '#' ? 'baleia' : ch === 'o' ? 'barriga' : 'branco';
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) g[58 + y * 2 + a][22 + x * 2 + b] = nome;
  }));
  for (const [x, y] of [[30, 54], [33, 50], [36, 53], [28, 49], [38, 47], [33, 45], [26, 44], [40, 42]]) { g[y][x] = 'branco'; g[y][x + 1] = 'branco'; }
  for (let y = 0; y < A; y++) {
    const le = 11 + Math.floor(hash(1, Math.floor(y / 6)) * 8), ld = 104 - Math.floor(hash(2, Math.floor(y / 6)) * 8);
    for (let x = 0; x < L; x++) if (x < le || x > ld) {
      const h = hash(Math.floor(x / 2), Math.floor(y / 2));
      g[y][x] = h > 0.78 ? 'musgo' : h > 0.34 ? 'rocha1' : 'rocha2';
    }
  }
  const d = Object.fromEntries(Object.keys(CORES).map((k) => [k, '']));
  for (let y = 0; y < A; y++) {
    let ini = 0;
    for (let x = 1; x <= L; x++) if (x === L || g[y][x] !== g[y][ini]) { d[g[y][ini]] += `M${ini} ${y}h${x - ini}v1h-${x - ini}z`; ini = x; }
  }
  const caminhos = Object.keys(CORES).map((k) => `<path d="${d[k]}" fill="${CORES[k]}"></path>`).join('');
  return `<svg class="arte" width="296" height="466" viewBox="0 0 120 188" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${caminhos}</svg>`;
}

const IC = {
  PRESETS: 'M3 3h10v10H3zM6 6h4M6 9h4', CHORDS: 'M3 13V5M8 13V3M13 13V7M1 13h14', ONESHOTS: 'M2 8h3l2-5 2 10 2-5h3',
  TEXTURES: 'M2 2h5v5H2zM9 9h5v5H9zM9 2h5v5H9zM2 9h5v5H2z', HISTORY: 'M8 3a5 5 0 1 1-5 5M8 5v3l2 2M1 5l2 3 2-3',
  INST: 'M8 2v9M5 11a3 3 0 1 0 6 0 3 3 0 1 0-6 0', ENV: 'M2 13L5 3l4 5h3l2 5', CHOP: 'M4 2v12M8 2v12M12 2v12M1 8h14',
  LINK: 'M6 10l4-4M3 8l-1 1a3 3 0 0 0 5 5l1-1M13 8l1-1a3 3 0 0 0-5-5L8 3', IMPORT: 'M8 2v8M5 7l3 3 3-3M2 12v2h12v-2',
};
const DICAS = { PRESETS: 'presets de fábrica e os seus', CHORDS: 'tipo de acorde do CHORD', ONESHOTS: 'sons da biblioteca', TEXTURES: 'textura de fundo enquanto há nota presa', HISTORY: 'voltar a um estado anterior', INST: 'aba INST', ENV: 'envelope dos osciladores', CHOP: 'fatiar o som nos pads', LINK: 'copiar um link com estes ajustes', IMPORT: 'importar um som' };
const icone = (n) => `<button type="button" class="ic" data-ic="${n}" title="${DICAS[n]}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#ffd93b" stroke-width="1.5" aria-hidden="true"><path d="${IC[n]}"></path></svg>${n}</button>`;
const knob = (chave, rotulo, comValor = true) => `<div class="i-knobc"><span class="tt">${rotulo}</span><div class="kn" role="slider" tabindex="0" aria-label="${rotulo}" aria-valuemin="0" aria-valuemax="127" data-c="${chave}"><i></i></div>${comValor ? `<span class="vl" data-v="${chave}"></span>` : ''}</div>`;
const fader = (chave, rotulo) => `<label class="i-fader"><span class="tt">${rotulo}</span><input class="i-r" type="range" min="0" max="127" aria-label="${rotulo}" data-c="${chave}"><span class="vl" data-v="${chave}"></span></label>`;
// controle de um valor aninhado: data-p é o caminho no estado, data-f o formato
const campo = (caminho, rotulo, min, max, passo, f) => `<label class="i-fader"><span class="tt">${rotulo}</span><input class="i-r" type="range" min="${min}" max="${max}" step="${passo}" aria-label="${rotulo}" data-p="${caminho}" data-f="${f}"><span class="vl" data-pv="${caminho}" data-f="${f}"></span></label>`;
const FMT = {
  pct: (x) => `${Math.round(x * 100)}%`, s: (x) => (x < 1 ? `${Math.round(x * 1000)} ms` : `${x.toFixed(2).replace('.', ',')} s`), hz: (x) => `${x.toFixed(2).replace('.', ',')} Hz`,
  db: (x) => `${x > 0 ? '+' : ''}${Math.round(x)} dB`, st: (x) => `${x > 0 ? '+' : ''}${Math.round(x)} st`, ct: (x) => `${x > 0 ? '+' : ''}${Math.round(x)} ct`, raz: (x) => `${x.toFixed(1).replace('.', ',')}:1`, n: (x) => `${Math.round(x)}`,
};
const CAMPOS_FX = {
  delay: [campo('fx.delay.tempo', 'TEMPO', 0.02, 1.2, 0.01, 's'), campo('fx.delay.volta', 'VOLTA', 0, 0.9, 0.01, 'pct'), fader('delay', 'MIX')],
  reverb: [campo('fx.reverb.sala', 'SALA', 0.3, 6, 0.1, 's'), campo('fx.reverb.agudos', 'AGUDOS', 0, 1, 0.01, 'pct'), fader('reverb', 'MIX')],
  chorus: [campo('fx.chorus.taxa', 'TAXA', 0.05, 5, 0.05, 'hz'), campo('fx.chorus.fundo', 'FUNDO', 0, 1, 0.01, 'pct'), campo('fx.chorus.mix', 'MIX', 0, 1, 0.01, 'pct')],
  comp: [campo('fx.comp.limiar', 'LIMIAR', -50, 0, 1, 'db'), campo('fx.comp.razao', 'RAZÃO', 1, 20, 0.5, 'raz')],
  wide: [campo('fx.wide.largura', 'LARGURA', 0, 2, 0.01, 'pct')],
  flanger: [campo('fx.flanger.taxa', 'TAXA', 0.05, 5, 0.05, 'hz'), campo('fx.flanger.volta', 'VOLTA', 0, 0.9, 0.01, 'pct'), campo('fx.flanger.mix', 'MIX', 0, 1, 0.01, 'pct')],
};
const NOME_FX = { delay: 'DELAY', reverb: 'REVERB', chorus: 'CHORUS', comp: 'COMP', wide: 'WIDE', flanger: 'FLANGER' };
const lerCaminho = (o, c) => c.split('.').reduce((x, k) => x?.[k], o);

function html() {
  return `<div class="i-raiz" id="i-raiz">
  <div class="i-titulo"><span class="luz"></span><span>BALEIASINT</span><span>|</span><span>INSTRUMENTO</span></div>
  <div class="i-cima">
    <div class="i-cena">${cenaSvg()}
      <div class="i-marca">BALEIASINT</div>
      <div class="i-col esq">${['PRESETS', 'CHORDS', 'ONESHOTS', 'TEXTURES', 'HISTORY'].map(icone).join('')}</div>
      <div class="i-col dir">${['INST', 'ENV', 'CHOP', 'LINK', 'IMPORT'].map(icone).join('')}</div>
      <div class="i-forjado" id="i-forjado" role="status" hidden><b>FORJADO</b><span class="vl" id="i-pai-a"></span><span class="vl mais">+</span><span class="vl" id="i-pai-b"></span></div>
      <button type="button" class="i-craft" id="i-craft" title="funde dois sons da biblioteca num som novo">CRAFT<small id="i-craft-sub">um clique, um som novo</small></button>
      <div class="i-craft-sub"><button type="button" class="bt" id="i-mod" title="ligado: o CRAFT funde o som carregado com outro" aria-pressed="false">MOD</button><button type="button" class="bt ve" id="i-caos" title="a mesma fusão, sem juízo">CHAOS</button></div>
    </div>
    <div class="i-painel">
      <div class="i-abas" id="i-abas">${['SAMPLER', 'OSC', 'INST', 'FX', 'ARP'].map((n) => `<button type="button" class="aba" data-aba="${n}">${n}</button>`).join('')}</div>

      <div class="i-sons" id="i-sons" hidden>
        <div class="i-linha"><span class="tt" id="i-sons-titulo"></span><span class="i-espaco"></span><span id="i-sons-acoes" class="i-linha"></span><button type="button" class="bt" id="i-fechar-sons">VOLTAR</button></div>
        <div class="caixa i-lista" id="i-lista"></div>
      </div>

      <section class="i-sampler" data-aba-corpo="SAMPLER">
        <div class="i-linha">
          <span class="i-nome" id="i-nome"></span><span class="tt">SLOT A</span><span class="tt" id="i-taxa"></span><span class="tt" id="i-dur"></span>
          <span class="i-espaco"></span>
          <span class="i-passo"><span class="tt">OCT</span><button type="button" class="bt mini" id="i-oct-menos" aria-label="oitava abaixo">◂</button><span class="vl" id="i-oct"></span><button type="button" class="bt mini" id="i-oct-mais" aria-label="oitava acima">▸</button></span>
          <span class="i-passo"><span class="tt">ROOT</span><button type="button" class="bt mini" id="i-root-menos" aria-label="nota de origem abaixo">◂</button><span class="vl" id="i-root"></span><button type="button" class="bt mini" id="i-root-mais" aria-label="nota de origem acima">▸</button></span>
        </div>
        <div class="caixa i-onda">
          <canvas id="i-canvas" role="img" aria-label="forma de onda do som carregado"></canvas>
          <div class="i-vazio" id="i-vazio"><button type="button" class="bt am" id="i-importar2">IMPORTAR UM SOM</button><span class="vl">ou arraste um arquivo aqui: WAV, MP3, OGG ou FLAC, até 30 s</span></div>
          <div class="i-erro" id="i-erro" role="alert" hidden></div>
        </div>
        <div class="i-envlinha">
          <div class="caixa i-env"><svg width="100%" height="56" viewBox="0 0 300 56" preserveAspectRatio="none" role="img" aria-label="envelope"><polyline id="i-envcurva" fill="none" stroke="#c8ff3c" stroke-width="2"></polyline></svg></div>
          <div class="i-modos">
            <button type="button" class="bt" data-t="loop">LOOP</button>
            <button type="button" class="bt" data-t="reverso">REVERSE</button>
            <button type="button" class="bt" data-t="norm">NORM</button>
            <button type="button" class="bt" id="i-estica" title="estica o som sem mudar a altura">STRETCH</button>
          </div>
        </div>
        <div class="i-controles">
          <div class="i-adsr">${knob('ataque', 'ATTACK')}${knob('decaimento', 'DECAY')}${knob('sustain', 'SUSTAIN')}${knob('release', 'RELEASE')}</div>
          <div class="caixa i-faders">${fader('pitch', 'PITCH')}${fader('corte', 'CUTOFF')}${fader('drive', 'DRIVE')}${fader('delay', 'DELAY')}${fader('reverb', 'REVERB')}</div>
        </div>
      </section>

      <section class="i-sampler" data-aba-corpo="OSC" hidden>
        <div class="i-linha">
          <button type="button" class="bt" id="i-single">SINGLE</button><button type="button" class="bt" id="i-multi">MULTI</button>
          <div class="i-aviso" id="i-osc-aviso"><span class="tt">A MISTURA ESTÁ TODA NO SAMPLE</span><button type="button" class="bt am" id="i-ouvir-osc">OUVIR OS OSCILADORES</button></div>
          <span class="i-espaco"></span>
          <label class="i-fader i-fm"><span class="tt">FM B→A</span><input class="i-r" type="range" min="0" max="1" step="0.01" aria-label="FM do oscilador B no A" data-p="fm" data-f="pct"><span class="vl" data-pv="fm" data-f="pct"></span></label>
          <button type="button" class="bt" id="i-osc-reset">RESET</button>
        </div>
        <div class="i-oscs" id="i-oscs">${[0, 1, 2].map((i) => `<div class="caixa i-osc" data-osc="${i}">
            <div class="i-linha"><button type="button" class="tt i-osc-nome" data-osc-sel="${i}">OSC ${'ABC'[i]}</button><span class="i-espaco"></span><button type="button" class="bt mini2" data-osc-on="${i}">ON</button></div>
            <svg width="100%" height="104" viewBox="0 0 170 104" preserveAspectRatio="none" role="img" aria-label="onda do oscilador em terreno 3D" data-osc-t="${i}"></svg>
            <div class="i-passo i-osc-onda"><button type="button" class="bt mini" data-osc-ant="${i}" aria-label="onda anterior">◂</button><span class="vl" data-osc-nome="${i}"></span><button type="button" class="bt mini" data-osc-prox="${i}" aria-label="próxima onda">▸</button></div>
          </div>`).join('')}</div>
        <div class="i-controles">
          <div class="caixa i-envs"><svg id="i-envs" width="100%" height="100%" viewBox="0 0 200 110" preserveAspectRatio="none" role="img" aria-label="envelope dos osciladores: arraste os pontos"><polyline id="i-envs-curva" fill="none" stroke="#7dff3c" stroke-width="2"></polyline><circle r="6" fill="#ffd93b" data-ponto="a"></circle><circle r="6" fill="#ffd93b" data-ponto="d"></circle><circle r="6" fill="#ffd93b" data-ponto="r"></circle></svg><span class="vl" id="i-envs-txt"></span></div>
          <div class="caixa i-vf">
            <div class="i-linha i-vf-topo"><span class="tt am-t" id="i-osc-sel-nome"></span><button type="button" class="bt mini2" id="i-grupo" title="os faders mexem nos três osciladores">GROUP</button><button type="button" class="bt mini2" id="i-link" title="PITCH muda nos três osciladores">PITCH LINK</button></div>
            <div class="i-vf-g">${[['nivel', 'LEVEL', 0, 1, 0.01, 'pct'], ['posicao', 'POSITION', 0, 1, 0.01, 'pct'], ['detune', 'DETUNE', -100, 100, 1, 'ct'], ['unison', 'UNISON', 1, 7, 1, 'n'], ['pitch', 'PITCH', -24, 24, 1, 'st'], ['pw', 'PW', 0, 1, 0.01, 'pct']].map(([k, r, a, b, p, f]) => `<label class="i-vfc"><span class="tt">${r}</span><input class="i-r i-rv" type="range" min="${a}" max="${b}" step="${p}" aria-label="${r}" data-of="${k}" data-f="${f}"><span class="vl" data-ofv="${k}" data-f="${f}"></span></label>`).join('')}</div>
          </div>
        </div>
      </section>

      <section class="i-sampler" data-aba-corpo="INST" hidden>
        <div class="i-linha"><button type="button" class="bt" id="i-chop" title="os pads da MPK tocam as fatias">CHOP NOS PADS</button><span class="tt" id="i-chop-txt"></span></div>
        <div class="caixa i-onda2"><canvas id="i-canvas2" role="img" aria-label="som fatiado em oito partes"></canvas></div>
        <div class="i-fatias" id="i-fatias">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<button type="button" class="caixa i-fatia" data-fatia="${i}"><span class="tt">PAD ${i + 1}</span><span class="vl" data-fatia-t="${i}"></span></button>`).join('')}</div>
        <div class="i-inst">
          <div class="caixa i-instc"><div class="tt">VOZES</div><div class="i-passo"><button type="button" class="bt mini" id="i-vozes-menos" aria-label="menos vozes">◂</button><span class="vl i-grande" id="i-vozes"></span><button type="button" class="bt mini" id="i-vozes-mais" aria-label="mais vozes">▸</button></div><button type="button" class="bt" id="i-poly"></button></div>
          <div class="caixa i-instc i-cols">${campo('glide', 'GLIDE', 0, 1, 0.005, 's')}${campo('sensVel', 'VELOC.', 0, 1, 0.01, 'pct')}${campo('bendSt', 'BEND', 1, 24, 1, 'st')}</div>
        </div>
      </section>

      <section class="i-sampler" data-aba-corpo="FX" hidden>
        <div class="i-linha"><button type="button" class="bt" id="i-bypass" title="desliga todos os efeitos sem perder a escolha">BYPASS FX</button><button type="button" class="bt" id="i-todos" title="liga os seis">ALL ON</button><button type="button" class="bt" id="i-nenhum" title="desliga os seis">ALL OFF</button></div>
        <div class="i-fxlista">${Object.keys(NOME_FX).map((k) => `<div class="caixa i-fxl"><button type="button" class="bt" data-fx="${k}">${NOME_FX[k]}</button>${CAMPOS_FX[k].join('')}</div>`).join('')}</div>
      </section>

      <section class="i-sampler" data-aba-corpo="ARP" hidden>
        <div class="i-linha"><button type="button" class="bt" id="i-arp2">ARP</button><span class="tt">16 PASSOS: CLIQUE PARA LIGAR OU DESLIGAR</span></div>
        <div class="i-passos" id="i-passos">${Array.from({ length: 16 }, (_, i) => `<button type="button" class="pas" data-passo="${i}" aria-label="passo ${i + 1}">${i + 1}</button>`).join('')}</div>
        <div class="i-arpg">
          <div class="caixa i-instc"><div class="tt">DIVISION</div><div class="i-passo"><button type="button" class="bt mini" id="i-div-a" aria-label="divisão anterior">◂</button><span class="vl i-grande" id="i-div"></span><button type="button" class="bt mini" id="i-div-p" aria-label="próxima divisão">▸</button></div></div>
          <div class="caixa i-instc"><div class="tt">MODE</div><div class="i-passo"><button type="button" class="bt mini" id="i-modo-a" aria-label="modo anterior">◂</button><span class="vl i-grande" id="i-modo"></span><button type="button" class="bt mini" id="i-modo-p" aria-label="próximo modo">▸</button></div></div>
          <div class="caixa i-instc"><div class="tt">OCT</div><div class="i-passo"><button type="button" class="bt mini" id="i-aoct-a" aria-label="menos oitavas">◂</button><span class="vl i-grande" id="i-aoct"></span><button type="button" class="bt mini" id="i-aoct-p" aria-label="mais oitavas">▸</button></div></div>
          <div class="caixa i-instc">${campo('arp.swing', 'SWING', 0, 0.6, 0.01, 'pct')}</div>
          <div class="caixa i-instc"><div class="tt">LATCH</div><button type="button" class="bt" id="i-latch">LATCH</button></div>
          <div class="caixa i-instc">${campo('arp.bpm', 'BPM', 40, 240, 1, 'n')}</div>
        </div>
      </section>
    </div>
    <div class="i-dir">
      <div class="i-c">${knob('master', 'MASTER')}</div>
      <div class="tt i-c">EQ</div>
      <div class="caixa" style="height:30px"><svg width="100%" height="28" viewBox="0 0 150 28" preserveAspectRatio="none" role="img" aria-label="curva de equalização"><polyline id="i-eqcurva" fill="none" stroke="#7dff3c" stroke-width="2"></polyline></svg></div>
      <div class="i-eq">${campo('eq.grave', 'G', -12, 12, 1, 'db')}${campo('eq.medio', 'M', -12, 12, 1, 'db')}${campo('eq.agudo', 'A', -12, 12, 1, 'db')}</div>
      <button type="button" class="bt" id="i-tape" title="oscilação e saturação de fita">TAPE</button>
      <div class="tt i-c">FILTRO</div>
      <div class="caixa" style="height:50px"><svg width="100%" height="48" viewBox="0 0 150 62" preserveAspectRatio="none" role="img" aria-label="curva do filtro"><polyline id="i-filtrocurva" fill="none" stroke="#7dff3c" stroke-width="2"></polyline></svg></div>
      <div class="i-filtros">${FILTROS.map((n) => `<button type="button" class="bt" data-filtro="${n}">${n}</button>`).join('')}</div>
      <div class="i-dois">${knob('corte', 'FREQ', false)}${knob('ressonancia', 'RES', false)}</div>
    </div>
  </div>
  <div class="i-baixo">
    <div class="i-fx"><div class="tt i-c">EFEITOS</div><div class="i-fxgrade">${Object.keys(NOME_FX).map((k) => `<button type="button" class="fxb" data-fxb="${k}"><u></u>${NOME_FX[k]}</button>`).join('')}</div></div>
    <div class="i-teclas">
      <div class="i-linha">
        <button type="button" class="bt" id="i-preset-a" aria-label="preset anterior">◂</button>
        <button type="button" class="i-preset" id="i-preset" title="abrir a lista de presets"></button>
        <button type="button" class="bt" id="i-preset-p" aria-label="próximo preset">▸</button>
        <button type="button" class="bt am" id="i-salvar" title="guarda os ajustes atuais como um preset seu">SALVAR</button>
      </div>
      <div class="i-linha">
        <span class="tt">SAMPLE</span>
        <input class="i-r ver" type="range" min="0" max="127" aria-label="mistura entre o sample e os osciladores" data-c="mistura" style="flex:1">
        <span class="tt">SYNTH</span>
      </div>
      <div class="i-tecl">
        <div class="i-tecl-lado"><button type="button" class="bt" id="i-chord" title="uma tecla toca um acorde">CHORD</button><button type="button" class="bt" id="i-arp" title="arpeja o que estiver preso">ARP</button></div>
        <div class="i-teclado" id="i-teclado"></div>
        <div class="i-tecl-lado"><span class="tt">OCT</span><span class="vl" style="font-size:24px" id="i-oct2"></span></div>
      </div>
    </div>
  </div>
  <div class="i-mpk">
    <div class="i-linha"><span class="tt am-t">NA MPK</span><span class="tt" id="i-pads-txt"></span><span class="tt">JOYSTICK: X DOBRA A ALTURA, CIMA VIBRATO, BAIXO ABRE O FILTRO</span></div>
    <div class="i-mpk-k">${MAPA_K.map((c, i) => `<div class="caixa"><span class="tt am-t">K${i + 1} ${ROTULO_K[c]}</span><span class="vl" data-v="${c}"></span></div>`).join('')}</div>
  </div>
</div>`;
}

export function ligarInstrumento({ $, midi, mapa, deducao, estado, som, marcar }) {
  const raizSec = $('instrumento');
  raizSec.innerHTML = html();
  const raiz = $('i-raiz');
  const q = (sel) => raiz.querySelector(sel), qq = (sel) => raiz.querySelectorAll(sel);
  const cl = (o) => JSON.parse(JSON.stringify(o));

  // o estado é lido antes de tudo; um link com ajustes (#i=...) entra por cima, sem mexer no som
  let v = (() => { try { return validarInstrumento(JSON.parse(localStorage.getItem(CHAVE_INSTRUMENTO))); } catch { return validarInstrumento(null); } })();
  const doLink = (() => {
    const m = /^#i=(.+)$/.exec(location.hash); if (!m) return null;
    try { const o = JSON.parse(decodeURIComponent(atob(m[1]))); history.replaceState(null, '', location.pathname); return o; } catch { return null; }
  })();
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#i=')) location.reload(); });
  if (doLink) v = validarInstrumento({ ...v, ...doLink, aberto: true, somId: v.somId, semeado: v.semeado });

  let som_ = null, cortes = null;       // som carregado; pontos do Chop, em amostras
  let aba = 'SAMPLER', painel = null;
  let sujo = true, ondaSuja = true, oscSuja = true;
  let presetAtual = -1;
  let presetsMeus = (() => { try { const a = JSON.parse(localStorage.getItem(CHAVE_PRESETS)); return Array.isArray(a) ? a.filter((p) => p && typeof p.nome === 'string' && p.v) : []; } catch { return []; } })();
  const todosPresets = () => [...PRESETS_FABRICA.map((p) => ({ ...p, fabrica: true })), ...presetsMeus];

  /* ---------- estado e motor ---------- */
  let timerSalvar = null, timerHist = null;
  const historico = [];
  const retrato = () => cl(v);
  function lembrar(rotulo) {
    historico.unshift({ rotulo, quando: new Date().toLocaleTimeString('pt-BR'), v: retrato(), som: som_ ? som_.nome : '—' });
    historico.length = Math.min(historico.length, 30);
    if (painel === 'HISTORY') pintarPainel();
  }
  function salvar() {
    clearTimeout(timerSalvar);
    timerSalvar = setTimeout(() => { try { localStorage.setItem(CHAVE_INSTRUMENTO, JSON.stringify(v)); } catch { /* sem espaço: segue sem guardar */ } }, 300);
    clearTimeout(timerHist);
    timerHist = setTimeout(() => { if (!historico.length || JSON.stringify(historico[0].v) !== JSON.stringify(v)) lembrar('ajustes'); }, 1500);
  }
  function definir(chave, valor) {
    v[chave] = valor;
    som.sampler?.definir(chave, valor);
    if (['reverso', 'norm', 'estica'].includes(chave)) { ondaSuja = true; recortar(); }
    sujo = true; salvar(); marcar();
  }
  function definirCaminho(caminho, valor) {
    const partes = caminho.split('.'), topo = partes[0];
    if (partes.length === 1) { definir(topo, valor); return; }
    const novo = cl(v[topo]); let x = novo;
    for (const k of partes.slice(1, -1)) x = x[k];
    x[partes[partes.length - 1]] = valor;
    definir(topo, novo);
  }
  function mostrarErro(msg) { const e = $('i-erro'); e.textContent = msg || ''; e.hidden = !msg; if (msg) { irPara('SAMPLER'); } }

  function canaisDoSom() { return som_ ? Array.from({ length: som_.buffer.numberOfChannels }, (_, i) => som_.buffer.getChannelData(i)) : null; }
  function canaisAtivos() { return som_ ? processarCanais(canaisDoSom(), v) : null; }
  function recortar() {
    const c = canaisAtivos();
    cortes = c ? fatiar(c[0], som_.buffer.sampleRate) : null;
    sujo = true;
  }
  function aplicarSom(s) {
    som_ = s; v.somId = s.id; ondaSuja = true; sujo = true;
    som.sampler?.soltarTudo();
    som.sampler?.carregar(s.buffer);
    recortar();
    if (s.root !== null && s.root !== undefined) definir('root', s.root);
    salvar(); marcar();
    if (painel === 'ONESHOTS') pintarPainel();
  }
  function tirarSom() {
    som_ = null; v.somId = null; cortes = null; ondaSuja = true; sujo = true;
    som.sampler?.soltarTudo(); som.sampler?.carregar(null);
    salvar(); marcar();
  }
  function aplicarTextura() {
    const s = som.sampler; if (!s) return;
    if (!v.textura) { s.definirTextura(null); return; }
    const taxa = som.motor.ctx.sampleRate, c = gerarTextura(v.textura.nome, taxa);
    const b = new AudioBuffer({ length: c.length, numberOfChannels: 1, sampleRate: taxa }); b.copyToChannel(c, 0);
    s.definirTextura(b);
  }
  /** Troca todos os ajustes de uma vez: preset, histórico. O som só muda se o estado novo apontar outro. */
  async function aplicarEstado(novo, rotulo) {
    lembrar(rotulo);
    const { aberto, semeado, mod } = v;
    v = validarInstrumento({ ...novo, aberto, semeado, mod });
    pararArp();
    som.sampler?.soltarTudo();
    som.sampler?.definirTudo(v);
    aplicarTextura();
    ondaSuja = true; oscSuja = true; sujo = true; salvar(); marcar();
    if (v.somId && (!som_ || som_.id !== v.somId)) {
      const s = await ler(v.somId).catch(() => null);
      if (s) { const r = v.root; aplicarSom(s); definir('root', r); } else v.somId = som_ ? som_.id : null;
    } else if (som_) { v.somId = som_.id; recortar(); }
  }

  /* ---------- importar ---------- */
  async function importarArquivo(arquivo) {
    if (!arquivo) return;
    mostrarErro('');
    try { lembrar('antes de importar'); aplicarSom(await importar(arquivo.name, await arquivo.arrayBuffer())); } catch (e) { mostrarErro(`${arquivo.name}: ${e.message}`); }
  }
  const entrada = document.createElement('input');
  entrada.type = 'file'; entrada.accept = '.wav,.mp3,.ogg,.oga,.flac,audio/*'; entrada.hidden = true; entrada.id = 'i-arquivo';
  raiz.append(entrada);
  entrada.addEventListener('change', () => { importarArquivo(entrada.files[0]); entrada.value = ''; });
  $('i-importar2').addEventListener('click', () => entrada.click());
  let arrastos = 0;
  raizSec.addEventListener('dragenter', (e) => { e.preventDefault(); arrastos++; raiz.classList.add('arrastando'); });
  raizSec.addEventListener('dragover', (e) => e.preventDefault());
  raizSec.addEventListener('dragleave', () => { if (--arrastos <= 0) { arrastos = 0; raiz.classList.remove('arrastando'); } });
  raizSec.addEventListener('drop', (e) => { e.preventDefault(); arrastos = 0; raiz.classList.remove('arrastando'); importarArquivo(e.dataTransfer.files[0]); });

  /* ---------- CRAFT ---------- */
  let forjando = false, timerForjado = null;
  const ceder = () => new Promise((r) => setTimeout(r));
  const rngPar = sorteador(Date.now() >>> 0);
  function mostrarForjado(a, b) {
    $('i-pai-a').textContent = a; $('i-pai-b').textContent = b; $('i-forjado').hidden = false;
    clearTimeout(timerForjado); timerForjado = setTimeout(() => { $('i-forjado').hidden = true; }, 4000);
  }
  $('i-forjado').addEventListener('click', () => { $('i-forjado').hidden = true; });
  async function craft(caos) {
    if (forjando) return;
    mostrarErro('');
    forjando = true; sujo = true; marcar();
    try {
      const sons = await listar();
      const par = escolherPar(sons.map((x) => x.id), som_ ? som_.id : null, v.mod, rngPar);
      if (!par) { fecharPainel(); mostrarErro('importe ao menos um som para o CRAFT ter o que fundir'); return; }
      const [a, b] = await Promise.all(par.map(ler));
      if (!a || !b) throw new Error('um dos sons sumiu da biblioteca');
      const canais = (s) => paraMono(Array.from({ length: s.buffer.numberOfChannels }, (_, i) => s.buffer.getChannelData(i)));
      const r = await forjar(canais(a), canais(b), { taxa: a.buffer.sampleRate, semente: Math.floor(rngPar() * 2 ** 32), caos, mesmo: par[0] === par[1], ceder });
      lembrar('antes do CRAFT');
      const novo = await guardarForjado(nomeForjado(a.nome, b.nome), paraWav(r.amostras, a.buffer.sampleRate), r.root, par);
      aplicarSom(novo);
      mostrarForjado(a.nome, b.nome);
    } catch (e) { fecharPainel(); mostrarErro(`o CRAFT falhou: ${e.message}`); } finally { forjando = false; sujo = true; marcar(); }
  }
  $('i-craft').addEventListener('click', () => craft(false));
  $('i-caos').addEventListener('click', () => craft(true));
  $('i-mod').addEventListener('click', () => definir('mod', !v.mod));

  /* ---------- abas e painéis ---------- */
  function irPara(nome) { aba = nome; fecharPainel(); ondaSuja = true; oscSuja = true; sujo = true; marcar(); }
  $('i-abas').addEventListener('click', (e) => { const b = e.target.closest('[data-aba]'); if (b) irPara(b.dataset.aba); });
  function fecharPainel() { painel = null; sujo = true; ondaSuja = true; marcar(); }
  function abrirPainel(nome) { painel = painel === nome ? null : nome; if (painel) pintarPainel(); sujo = true; ondaSuja = true; marcar(); }
  $('i-fechar-sons').addEventListener('click', fecharPainel);
  raiz.querySelector('.i-cena').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ic]'); if (!b) return;
    const n = b.dataset.ic;
    if (n === 'IMPORT') entrada.click();
    else if (n === 'INST') irPara('INST');
    else if (n === 'ENV') irPara('OSC');
    else if (n === 'CHOP') { definir('chop', !v.chop); irPara('INST'); }
    else abrirPainel(n);
  });

  const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt !== undefined) x.textContent = txt; if (tag === 'button') x.type = 'button'; return x; };
  const linhaLista = (nome, marca, atual, abrirItem, extra = []) => {
    const l = el('div', `i-som${atual ? ' atual' : ''}`), a = el('button', 'abre');
    a.title = nome; a.append(el('span', 'n', nome), el('span', 'tt am-t', marca || ''));
    a.addEventListener('click', abrirItem); l.append(a, ...extra); return l;
  };
  function botaoApagar(rotulo, faz) {
    const x = el('button', 'bt', 'APAGAR'); x.setAttribute('aria-label', `apagar ${rotulo}`);
    let armado = null;
    x.addEventListener('click', async () => {
      if (!armado) { x.textContent = 'CERTEZA?'; x.classList.add('ve'); armado = setTimeout(() => { armado = null; x.textContent = 'APAGAR'; x.classList.remove('ve'); }, 3000); return; }
      clearTimeout(armado); await faz();
    });
    return x;
  }
  const fmtDur = (d) => (d === null ? '' : `${d.toFixed(2).replace('.', ',')} s`);

  async function pintarPainel() {
    const lista = $('i-lista'), acoes = $('i-sons-acoes');
    $('i-sons-titulo').textContent = painel; acoes.textContent = '';
    if (painel === 'ONESHOTS') {
      const imp = el('button', 'bt am', 'IMPORTAR'); imp.id = 'i-importar3'; imp.addEventListener('click', () => entrada.click()); acoes.append(imp);
      const sons = await listar();
      if (painel !== 'ONESHOTS') return;
      lista.textContent = '';
      if (!sons.length) { lista.append(el('div', 'vl i-vaziol', 'nenhum som ainda: importe um arquivo')); return; }
      for (const s of sons) {
        const linha = linhaLista(s.nome, s.forjado ? 'FORJADO' : '', som_ && som_.id === s.id, async () => {
          try { const x = await ler(s.id); if (x) { lembrar('antes de trocar o som'); aplicarSom(x); } else pintarPainel(); } catch (e) { fecharPainel(); mostrarErro(`${s.nome}: ${e.message}`); }
        }, [botaoApagar(s.nome, async () => {
          await apagar(s.id);
          if (som_ && som_.id === s.id) {
            const resto = await listar();
            const proximo = resto.length ? await ler(resto[0].id) : null;
            if (proximo) aplicarSom(proximo); else tirarSom();
          }
          pintarPainel();
        })]);
        linha.querySelector('.abre').append(el('span', 'vl', fmtDur(s.dur)));
        lista.append(linha);
      }
      return;
    }
    lista.textContent = '';
    if (painel === 'PRESETS') {
      todosPresets().forEach((p, i) => {
        const extras = [];
        if (!p.fabrica) {
          const ren = el('input', 'i-nomep'); ren.value = p.nome; ren.setAttribute('aria-label', 'nome do preset');
          ren.addEventListener('change', () => { p.nome = ren.value.trim() || p.nome; guardarPresets(); sujo = true; marcar(); });
          extras.push(ren, botaoApagar(p.nome, () => { presetsMeus = presetsMeus.filter((x) => x !== p); presetAtual = -1; guardarPresets(); pintarPainel(); sujo = true; marcar(); }));
        }
        lista.append(linhaLista(p.nome, p.fabrica ? 'FÁBRICA' : 'SEU', i === presetAtual, () => carregarPreset(i), extras));
      });
    } else if (painel === 'CHORDS') {
      const liga = el('button', `bt${v.chord.on ? ' on' : ''}`, v.chord.on ? 'CHORD LIGADO' : 'CHORD DESLIGADO');
      liga.addEventListener('click', () => { definirCaminho('chord.on', !v.chord.on); pintarPainel(); }); acoes.append(liga);
      for (const t of Object.keys(ACORDES)) {
        lista.append(linhaLista(t, ACORDES[t].map((s) => `+${s}`).join(' '), v.chord.tipo === t, () => { definir('chord', { on: true, tipo: t }); pintarPainel(); }));
      }
    } else if (painel === 'TEXTURES') {
      const nivel = el('input', 'i-r'); nivel.type = 'range'; nivel.min = 0; nivel.max = 1; nivel.step = 0.01; nivel.value = v.textura?.nivel ?? 0.2; nivel.setAttribute('aria-label', 'nível da textura'); nivel.id = 'i-tex-nivel'; nivel.style.width = '180px';
      nivel.addEventListener('input', () => { if (v.textura) definir('textura', { ...v.textura, nivel: +nivel.value }); });
      acoes.append(el('span', 'tt', 'NÍVEL'), nivel);
      lista.append(linhaLista('SEM TEXTURA', '', !v.textura, () => { definir('textura', null); aplicarTextura(); pintarPainel(); }));
      for (const t of TEXTURAS) lista.append(linhaLista(t, '', v.textura?.nome === t, () => { definir('textura', { nome: t, nivel: +nivel.value }); aplicarTextura(); pintarPainel(); }));
    } else if (painel === 'HISTORY') {
      if (!historico.length) lista.append(el('div', 'vl i-vaziol', 'nada ainda: mexa em algo e o estado anterior aparece aqui'));
      for (const h of historico) lista.append(linhaLista(`${h.quando} · ${h.rotulo}`, h.som, false, () => aplicarEstado(h.v, 'antes de voltar')));
    } else if (painel === 'LINK') {
      const { aberto, semeado, mod, somId, ...resto } = v;
      const url = `${location.origin}${location.pathname}#i=${btoa(encodeURIComponent(JSON.stringify(resto)))}`;
      const c = el('textarea', 'i-linktxt'); c.readOnly = true; c.value = url; c.id = 'i-linktxt'; c.setAttribute('aria-label', 'link com os ajustes');
      const copia = el('button', 'bt am', 'COPIAR'); copia.id = 'i-copiar';
      copia.addEventListener('click', async () => { c.select(); try { await navigator.clipboard.writeText(url); copia.textContent = 'COPIADO'; } catch { copia.textContent = 'CTRL+C'; } });
      acoes.append(copia);
      lista.append(el('div', 'vl i-vaziol', 'o link guarda os ajustes do painel; o som não vai junto'), c);
    }
  }

  /* ---------- presets ---------- */
  function guardarPresets() { try { localStorage.setItem(CHAVE_PRESETS, JSON.stringify(presetsMeus)); } catch { /* sem espaço */ } if (painel === 'PRESETS') pintarPainel(); }
  function carregarPreset(i) {
    const p = todosPresets()[i]; if (!p) return;
    presetAtual = i;
    const base = p.fabrica ? { ...padraoInstrumento(), ...p.v, somId: v.somId, root: v.root, arp: { ...padraoInstrumento().arp, ...(p.v.arp || {}) }, chord: { ...padraoInstrumento().chord, ...(p.v.chord || {}) } } : p.v;
    aplicarEstado(base, 'antes do preset').then(() => { if (painel === 'PRESETS') pintarPainel(); });
  }
  const passoPreset = (d) => { const n = todosPresets().length; carregarPreset((Math.max(presetAtual, d > 0 ? -1 : 0) + d + n) % n); };
  $('i-preset-a').addEventListener('click', () => passoPreset(-1));
  $('i-preset-p').addEventListener('click', () => passoPreset(1));
  $('i-preset').addEventListener('click', () => abrirPainel('PRESETS'));
  $('i-salvar').addEventListener('click', () => {
    const { aberto, semeado, mod, ...resto } = v;
    presetsMeus.push({ nome: `meu som ${presetsMeus.length + 1}`, v: cl(resto) });
    presetAtual = PRESETS_FABRICA.length + presetsMeus.length - 1;
    guardarPresets(); sujo = true; marcar();
  });

  /* ---------- knobs e faders ---------- */
  const lerK = (c) => paraKnob(c, v[c]);
  qq('.kn').forEach((k) => {
    const c = k.dataset.c; let inicioY = 0, inicioV = 0, preso = false;
    k.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; preso = true; inicioY = e.clientY; inicioV = lerK(c); k.setPointerCapture(e.pointerId); e.preventDefault(); k.focus(); });
    k.addEventListener('pointermove', (e) => { if (preso) definir(c, deKnob(c, Math.min(127, Math.max(0, inicioV + ((inicioY - e.clientY) * 127) / 150)))); });
    const larga = () => { preso = false; };
    k.addEventListener('pointerup', larga); k.addEventListener('pointercancel', larga);
    k.addEventListener('dblclick', () => definir(c, validarInstrumento(null)[c]));
    k.addEventListener('wheel', (e) => { e.preventDefault(); definir(c, deKnob(c, lerK(c) + (e.deltaY < 0 ? 2 : -2))); }, { passive: false });
    k.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (d) { e.preventDefault(); definir(c, deKnob(c, lerK(c) + d)); }
    });
  });
  qq('input.i-r[data-c]').forEach((r) => r.addEventListener('input', () => definir(r.dataset.c, deKnob(r.dataset.c, +r.value))));
  qq('input.i-r[data-p]').forEach((r) => r.addEventListener('input', () => definirCaminho(r.dataset.p, +r.value)));
  qq('[data-t]').forEach((b) => b.addEventListener('click', () => definir(b.dataset.t, !v[b.dataset.t])));
  qq('[data-filtro]').forEach((b) => b.addEventListener('click', () => definir('filtro', b.dataset.filtro)));
  const passo = (id, chave, d, min, max) => $(id).addEventListener('click', () => definir(chave, Math.min(max, Math.max(min, v[chave] + d))));
  passo('i-oct-menos', 'oct', -1, -3, 3); passo('i-oct-mais', 'oct', 1, -3, 3);
  passo('i-root-menos', 'root', -1, 0, 127); passo('i-root-mais', 'root', 1, 0, 127);
  passo('i-vozes-menos', 'vozes', -1, 1, 8); passo('i-vozes-mais', 'vozes', 1, 1, 8);
  $('i-poly').addEventListener('click', () => definir('poly', !v.poly));
  const ESTICA = [1, 2, 4];
  $('i-estica').addEventListener('click', () => definir('estica', ESTICA[(ESTICA.indexOf(v.estica) + 1) % ESTICA.length]));
  $('i-tape').addEventListener('click', () => definir('tape', !v.tape));

  /* ---------- osciladores ---------- */
  const mudarOsc = (i, f) => { const o = cl(v.oscs); f(o[i]); oscSuja = true; definir('oscs', o); };
  qq('[data-osc-sel]').forEach((b) => b.addEventListener('click', () => { v.oscSel = +b.dataset.oscSel; oscSuja = true; sujo = true; salvar(); marcar(); }));
  qq('[data-osc-on]').forEach((b) => b.addEventListener('click', () => mudarOsc(+b.dataset.oscOn, (o) => { o.on = !o.on; })));
  const nOndas = ONDAS.length;
  qq('[data-osc-ant]').forEach((b) => b.addEventListener('click', () => mudarOsc(+b.dataset.oscAnt, (o) => { o.onda = (o.onda + nOndas - 1) % nOndas; })));
  qq('[data-osc-prox]').forEach((b) => b.addEventListener('click', () => mudarOsc(+b.dataset.oscProx, (o) => { o.onda = (o.onda + 1) % nOndas; })));
  qq('input[data-of]').forEach((r) => r.addEventListener('input', () => {
    const k = r.dataset.of, val = +r.value, o = cl(v.oscs), todos = v.grupo || (k === 'pitch' && v.pitchLink);
    o.forEach((x, i) => { if (todos || i === v.oscSel) x[k] = val; });
    oscSuja = true; definir('oscs', o);
  }));
  $('i-single').addEventListener('click', () => { const o = cl(v.oscs); o.forEach((x, i) => { x.on = i === v.oscSel; }); oscSuja = true; definir('oscs', o); });
  $('i-multi').addEventListener('click', () => { const o = cl(v.oscs); o.forEach((x) => { x.on = true; }); oscSuja = true; definir('oscs', o); });
  $('i-osc-reset').addEventListener('click', () => { oscSuja = true; definir('oscs', padraoInstrumento().oscs); definir('fm', 0); definir('envS', padraoInstrumento().envS); });
  $('i-grupo').addEventListener('click', () => definir('grupo', !v.grupo));
  $('i-link').addEventListener('click', () => definir('pitchLink', !v.pitchLink));
  $('i-ouvir-osc').addEventListener('click', () => {
    definir('mistura', 0.5);
    if (!v.oscs.some((o) => o.on)) mudarOsc(0, (o) => { o.on = true; });
  });
  // pontos do envelope: cada trecho tem até 60 unidades, em raiz quadrada do tempo
  const ENV_MAX = { a: 3, d: 4, r: 6 }, xEnv = () => {
    const a = 6 + 60 * Math.sqrt(v.envS.a / ENV_MAX.a), d = a + 60 * Math.sqrt(v.envS.d / ENV_MAX.d), r = d + 8 + 60 * Math.sqrt(v.envS.r / ENV_MAX.r);
    return { a, d, r };
  };
  const yS = (s) => 104 - s * 94;
  let pontoPreso = null;
  $('i-envs').addEventListener('pointerdown', (e) => { const c = e.target.closest('[data-ponto]'); if (!c) return; pontoPreso = c.dataset.ponto; $('i-envs').setPointerCapture(e.pointerId); e.preventDefault(); });
  $('i-envs').addEventListener('pointermove', (e) => {
    if (!pontoPreso) return;
    const b = $('i-envs').getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 200, y = ((e.clientY - b.top) / b.height) * 110;
    const pos = xEnv(), novo = { ...v.envS }, u = (dx) => Math.min(1, Math.max(0, dx / 60)) ** 2;
    if (pontoPreso === 'a') novo.a = Math.max(0.001, u(x - 6) * ENV_MAX.a);
    if (pontoPreso === 'd') { novo.d = Math.max(0.005, u(x - pos.a) * ENV_MAX.d); novo.s = Math.min(1, Math.max(0, (104 - y) / 94)); }
    if (pontoPreso === 'r') novo.r = Math.max(0.005, u(x - pos.d - 8) * ENV_MAX.r);
    definir('envS', novo);
  });
  const soltaPonto = () => { pontoPreso = null; };
  $('i-envs').addEventListener('pointerup', soltaPonto); $('i-envs').addEventListener('pointercancel', soltaPonto);

  /* ---------- chop ---------- */
  const canaisAtivosLen = () => som.sampler?.buffer?.length ?? Math.floor(som_.buffer.length * v.estica);
  function fatiaDe(i) {
    const c = cortes, sr = som_.buffer.sampleRate, total = canaisAtivosLen();
    return { inicio: c[i] / sr, duracao: ((i < 7 ? c[i + 1] : total) - c[i]) / sr };
  }
  function tocarFatia(i, velo) {
    if (!cortes || !som.sampler?.buffer) return false;
    const f = fatiaDe(i);
    if (f.duracao > 0) som.sampler.tocarFatia(f.inicio, f.duracao, velo);
    return true;
  }
  $('i-chop').addEventListener('click', () => definir('chop', !v.chop));
  $('i-fatias').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-fatia]'); if (!b || e.button !== 0) return;
    if (!$('bt-som').classList.contains('ligado')) $('bt-som').click();
    tocarFatia(+b.dataset.fatia, 110);
  });

  /* ---------- efeitos ---------- */
  const alternaFx = (k) => definirCaminho(`fx.${k}.on`, !v.fx[k].on);
  qq('[data-fx]').forEach((b) => b.addEventListener('click', () => alternaFx(b.dataset.fx)));
  qq('[data-fxb]').forEach((b) => b.addEventListener('click', () => alternaFx(b.dataset.fxb)));
  $('i-bypass').addEventListener('click', () => definir('bypass', !v.bypass));
  const todosFx = (on) => { const f = cl(v.fx); for (const k of Object.keys(f)) f[k].on = on; definir('fx', f); };
  $('i-todos').addEventListener('click', () => todosFx(true));
  $('i-nenhum').addEventListener('click', () => todosFx(false));

  /* ---------- acorde e arpejo ---------- */
  const presasTeclas = new Map();   // tecla → notas que ela soa
  const presasArp = [];
  let idxArp = 0, passoN = 0, proximo = 0, relogio = null, ordemArp = [], latchVazio = true;
  const acesas = new Set();
  const notasDaTecla = (n) => (v.chord.on ? ACORDES[v.chord.tipo].map((s) => n + s) : [n]);
  function pararArp() { clearInterval(relogio); relogio = null; presasArp.length = 0; ordemArp = []; idxArp = 0; passoN = 0; acesas.clear(); som.sampler?.soltarTudo(); }
  function tiqueArp() {
    const s = som.sampler; if (!s) return;
    const ctx = som.motor.ctx, durPasso = 60 / v.arp.bpm / DIVISOES[v.arp.div];
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.01;
    while (proximo < ctx.currentTime + 0.1) {
      if (idxArp === 0) ordemArp = notasDoArp(presasArp, v.arp.modo, v.arp.oct);
      if (!ordemArp.length) break;
      if (v.arp.passos[passoN % 16]) {
        const n = ordemArp[idxArp % ordemArp.length], atraso = passoN % 2 ? v.arp.swing * durPasso : 0;
        s.tocar(n, 100, proximo + atraso);
        s.soltar(n, proximo + atraso + durPasso * 0.8);
        idxArp = (idxArp + 1) % ordemArp.length;
      }
      passoN = (passoN + 1) % 16;
      proximo += durPasso;
    }
  }
  /** Tecla com a tela aberta. true = o instrumento cuidou; false = segue para o timbre. */
  function tecla(nota, velo, ligado) {
    const s = som.sampler;
    if (!v.aberto || !s) return false;
    if (ligado) {
      if (!s.pronto) return false;
      const notas = notasDaTecla(nota);
      presasTeclas.set(nota, notas);
      if (v.arp.on) {
        if (v.arp.latch && latchVazio) { presasArp.length = 0; idxArp = 0; }
        latchVazio = false;
        presasArp.push(...notas);
        if (!relogio) { proximo = 0; idxArp = 0; passoN = 0; relogio = setInterval(tiqueArp, 25); tiqueArp(); }
      } else for (const n of notas) { s.tocar(n, velo); acesas.add(n); }
      return true;
    }
    const notas = presasTeclas.get(nota);
    if (!notas) return false;
    presasTeclas.delete(nota);
    if (v.arp.on) {
      if (!presasTeclas.size) latchVazio = true;
      if (!v.arp.latch) {
        for (const n of notas) { const i = presasArp.indexOf(n); if (i >= 0) presasArp.splice(i, 1); }
        if (!presasArp.length) { clearInterval(relogio); relogio = null; idxArp = 0; }
      }
      return true;
    }
    for (const n of notas) { s.soltar(n); acesas.delete(n); }
    return true;
  }
  const trocaArp = () => { pararArp(); presasTeclas.clear(); latchVazio = true; definirCaminho('arp.on', !v.arp.on); };
  $('i-arp').addEventListener('click', trocaArp); $('i-arp2').addEventListener('click', trocaArp);
  $('i-chord').addEventListener('click', () => definirCaminho('chord.on', !v.chord.on));
  $('i-latch').addEventListener('click', () => { const era = v.arp.latch; definirCaminho('arp.latch', !era); if (era) { pararArp(); latchVazio = true; } });
  $('i-passos').addEventListener('click', (e) => { const b = e.target.closest('[data-passo]'); if (!b) return; const p = [...v.arp.passos]; p[+b.dataset.passo] = p[+b.dataset.passo] ? 0 : 1; definirCaminho('arp.passos', p); });
  const giraLista = (idA, idP, lista, caminho) => { const g = (d) => { const i = lista.indexOf(lerCaminho(v, caminho)); definirCaminho(caminho, lista[(i + d + lista.length) % lista.length]); }; $(idA).addEventListener('click', () => g(-1)); $(idP).addEventListener('click', () => g(1)); };
  giraLista('i-div-a', 'i-div-p', Object.keys(DIVISOES), 'arp.div');
  giraLista('i-modo-a', 'i-modo-p', MODOS_ARP, 'arp.modo');
  giraLista('i-aoct-a', 'i-aoct-p', [1, 2, 3, 4], 'arp.oct');

  /* ---------- teclado da tela, pelo mesmo caminho da MPK ---------- */
  const teclado = $('i-teclado');
  let baseTeclado = null;
  function construirTeclado() {
    baseTeclado = estado.base;
    const brancas = BRANCAS.map((s) => `<div class="kw" data-nota="${baseTeclado + s}"></div>`).join('');
    const pretas = PRETAS.map((s) => { const antes = BRANCAS.filter((b) => b < s).length; return `<div class="kb" data-nota="${baseTeclado + s}" style="left:calc(${(antes / 15) * 100}% - 11px)"></div>`; }).join('');
    teclado.innerHTML = brancas + pretas;
  }
  const canal = () => (mapa.mapa.teclas.canal - 1) & 0x0f;
  const enviar = (b) => { const o = deducao.estado.oitava; midi.injetar(b); deducao.estado.oitava = o; };
  const vel = (e, t) => { const r = t.getBoundingClientRect(); return Math.round(50 + 77 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))); };
  let notaPresa = null;
  teclado.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('[data-nota]'); if (!t || e.button !== 0) return;
    if (!$('bt-som').classList.contains('ligado')) $('bt-som').click();
    e.preventDefault();
    notaPresa = +t.dataset.nota; enviar([0x90 | canal(), notaPresa, vel(e, t)]);
  });
  window.addEventListener('pointermove', (e) => {
    if (notaPresa === null) return;
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#i-teclado [data-nota]'); if (!t) return;
    const n = +t.dataset.nota; if (n === notaPresa) return;
    enviar([0x80 | canal(), notaPresa, 0]); notaPresa = n; enviar([0x90 | canal(), n, vel(e, t)]);
  });
  const solta = () => { if (notaPresa !== null) { enviar([0x80 | canal(), notaPresa, 0]); notaPresa = null; } };
  window.addEventListener('pointerup', solta); window.addEventListener('pointercancel', solta);

  /* ---------- pintura ---------- */
  function curvaEnv() {
    const t = (x) => Math.sqrt(x);      // tempos curtos e longos cabem na mesma caixa
    const a = t(v.ataque), d = t(v.decaimento), r = t(v.release), s = 0.45, soma = a + d + s + r, k = 292 / soma;
    const y = (n) => (52 - n * 46).toFixed(1);
    const xs = [4, 4 + a * k, 4 + (a + d) * k, 4 + (a + d + s) * k, 296];
    return `${xs[0]},52 ${xs[1].toFixed(1)},${y(1)} ${xs[2].toFixed(1)},${y(v.sustain)} ${xs[3].toFixed(1)},${y(v.sustain)} ${xs[4]},52`;
  }
  function curvaFiltro() {
    const x = (Math.log(v.corte / 40) / Math.log(500)) * 150, r = Math.min(12, (v.ressonancia - 0.7) * 1.2);
    const f = (n) => Math.max(0, Math.min(150, n)).toFixed(1);
    if (v.filtro === 'LP') return `0,22 ${f(x - 18)},22 ${f(x)},${(22 - r).toFixed(1)} ${f(x + 34)},60`;
    if (v.filtro === 'HP') return `${f(x - 34)},60 ${f(x)},${(22 - r).toFixed(1)} ${f(x + 18)},22 150,22`;
    return `${f(x - 40)},60 ${f(x)},${(16 - r).toFixed(1)} ${f(x + 40)},60`;
  }
  function desenharOnda(cv, marcas) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return false;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    if (!som_) return true;
    const c = canaisAtivos()[0], picos = picosDaOnda(c, cv.width);
    g.fillStyle = '#c8ff3c';
    picos.forEach(([min, max], x) => {
      const a = (1 - max) * 0.5 * cv.height, b = (1 - min) * 0.5 * cv.height;
      g.fillRect(x, a, 1, Math.max(1, b - a));
    });
    if (marcas) { g.fillStyle = '#ffd93b'; for (const m of marcas) g.fillRect(Math.floor((m / c.length) * cv.width), 0, Math.max(1, dpr), cv.height); }
    return true;
  }
  function pintarOnda() {
    const cv = aba === 'INST' ? $('i-canvas2') : $('i-canvas');
    if (painel || (aba !== 'SAMPLER' && aba !== 'INST')) return;
    if (desenharOnda(cv, aba === 'INST' ? cortes : null)) ondaSuja = false;
  }
  function pintarOsc() {
    oscSuja = false;
    v.oscs.forEach((o, i) => {
      const t = terreno(o.onda, o.pw, o.posicao), ceu = i === 1;
      const fundo = ceu ? '#3b86e8' : '#2a2a33', cor = ceu ? '#eef6ff' : '#3a3a47';
      let det = 'M14 12h34v5H14zM22 7h16v5H22zM118 20h38v5h-38zM128 15h16v5h-16z';
      if (!ceu) { det = ''; for (let y = 0; y < 104; y += 10) for (let x = y % 20 ? 0 : 12; x < 170; x += 24) det += `M${x} ${y}h22v8h-22z`; }
      q(`[data-osc-t="${i}"]`).innerHTML = `<rect width="170" height="104" fill="${fundo}"></rect><path d="${det}" fill="${cor}"></path><path d="${t.p1}" fill="${o.on ? '#2fb542' : '#4b5a4b'}"></path><path d="${t.p2}" fill="${o.on ? '#46d858' : '#5e6f5e'}"></path><path d="${t.marca}" fill="none" stroke="#ffd93b" stroke-width="2"></path>`;
      q(`[data-osc-nome="${i}"]`).textContent = ONDAS[o.onda].nome;
      const on = q(`[data-osc-on="${i}"]`); on.classList.toggle('on', o.on); on.setAttribute('aria-pressed', o.on); on.textContent = o.on ? 'ON' : 'OFF';
      q(`[data-osc="${i}"]`).classList.toggle('sel', i === v.oscSel);
    });
    $('i-osc-sel-nome').textContent = v.grupo ? 'OSC A + B + C' : `OSC ${'ABC'[v.oscSel]}`;
    const o = v.oscs[v.oscSel];
    qq('input[data-of]').forEach((r) => { if (+r.value !== o[r.dataset.of]) r.value = o[r.dataset.of]; });
    qq('[data-ofv]').forEach((s) => { s.textContent = FMT[s.dataset.f](o[s.dataset.ofv]); });
  }
  function pintarControles() {
    sujo = false;
    qq('.kn').forEach((k) => {
      const c = k.dataset.c, n = lerK(c);
      k.firstElementChild.style.transform = `rotate(${INICIO_GIRO + (ARCO_GIRO * n) / 127}deg)`;
      k.setAttribute('aria-valuenow', n); k.setAttribute('aria-valuetext', textoDe(c, v[c]));
    });
    qq('input.i-r[data-c]').forEach((r) => { const n = lerK(r.dataset.c); if (+r.value !== n) r.value = n; });
    qq('input.i-r[data-p]').forEach((r) => { const n = lerCaminho(v, r.dataset.p); if (+r.value !== n) r.value = n; });
    qq('[data-v]').forEach((s) => { const t = textoDe(s.dataset.v, v[s.dataset.v]); if (s.textContent !== t) s.textContent = t; });
    qq('[data-pv]').forEach((s) => { s.textContent = FMT[s.dataset.f](lerCaminho(v, s.dataset.pv)); });
    const liga = (b, on, cls = 'on') => { b.classList.toggle(cls, on); b.setAttribute('aria-pressed', on); };
    qq('[data-t]').forEach((b) => liga(b, v[b.dataset.t]));
    qq('[data-filtro]').forEach((b) => liga(b, v.filtro === b.dataset.filtro));
    qq('[data-aba]').forEach((b) => liga(b, b.dataset.aba === aba && !painel));
    qq('[data-aba-corpo]').forEach((s) => { s.hidden = !!painel || s.dataset.abaCorpo !== aba; });
    $('i-sons').hidden = !painel;
    qq('[data-ic]').forEach((b) => liga(b, b.dataset.ic === painel || (b.dataset.ic === 'CHOP' && v.chop) || (b.dataset.ic === 'CHORDS' && v.chord.on) || (b.dataset.ic === 'TEXTURES' && !!v.textura)));
    $('i-oct').textContent = $('i-oct2').textContent = v.oct > 0 ? `+${v.oct}` : v.oct;
    $('i-root').textContent = nomeNota(v.root);
    $('i-envcurva').setAttribute('points', curvaEnv());
    $('i-filtrocurva').setAttribute('points', curvaFiltro());
    $('i-nome').textContent = som_ ? som_.nome : forjando ? 'preparando sons…' : 'nenhum som';
    $('i-nome').title = som_ ? som_.nome : '';
    $('i-taxa').textContent = som_ && som_.taxa ? `${(som_.taxa / 1000).toFixed(1).replace('.0', '')}K` : '';
    $('i-dur').textContent = som_ ? `${(som_.buffer.duration * v.estica).toFixed(2).replace('.', ',')} S` : '';
    $('i-vazio').hidden = !!som_ || v.mistura >= 1;
    liga($('i-mod'), v.mod, 'am');
    $('i-craft').disabled = $('i-caos').disabled = forjando;
    $('i-craft-sub').textContent = forjando ? 'forjando…' : 'um clique, um som novo';
    liga($('i-estica'), v.estica > 1); $('i-estica').textContent = v.estica > 1 ? `STRETCH ×${v.estica}` : 'STRETCH';
    liga($('i-tape'), v.tape);
    // OSC
    $('i-osc-aviso').hidden = v.mistura > 0.02;
    liga($('i-grupo'), v.grupo); liga($('i-link'), v.pitchLink);
    liga($('i-single'), v.oscs.filter((o) => o.on).length === 1); liga($('i-multi'), v.oscs.filter((o) => o.on).length > 1);
    const xe = xEnv(), ys = yS(v.envS.s);
    $('i-envs-curva').setAttribute('points', `6,104 ${xe.a.toFixed(1)},10 ${xe.d.toFixed(1)},${ys.toFixed(1)} ${(xe.d + 8).toFixed(1)},${ys.toFixed(1)} ${xe.r.toFixed(1)},104`);
    for (const [k, x, y] of [['a', xe.a, 10], ['d', xe.d, ys], ['r', xe.r, 104]]) { const c = q(`[data-ponto="${k}"]`); c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); }
    $('i-envs-txt').textContent = `A ${FMT.s(v.envS.a)} D ${FMT.s(v.envS.d)} S ${v.envS.s.toFixed(2).replace('.', ',')} R ${FMT.s(v.envS.r)}`;
    // INST
    liga($('i-chop'), v.chop);
    $('i-chop-txt').textContent = v.chop ? 'OS PADS TOCAM AS FATIAS' : 'OS PADS TOCAM O KIT';
    if (som_ && cortes) { const sr = som_.buffer.sampleRate; qq('[data-fatia-t]').forEach((s) => { s.textContent = `${(cortes[+s.dataset.fatiaT] / sr).toFixed(2).replace('.', ',')} s`; }); }
    $('i-vozes').textContent = v.poly ? v.vozes : 1;
    $('i-poly').textContent = v.poly ? 'POLY' : 'MONO'; liga($('i-poly'), !v.poly, 'am');
    // FX
    for (const k of Object.keys(NOME_FX)) { liga(q(`[data-fx="${k}"]`), v.fx[k].on); liga(q(`[data-fxb="${k}"]`), v.fx[k].on); }
    liga($('i-bypass'), v.bypass, 'am');
    // ARP
    for (const id of ['i-arp', 'i-arp2']) liga($(id), v.arp.on);
    liga($('i-chord'), v.chord.on); $('i-chord').textContent = v.chord.on ? v.chord.tipo : 'CHORD';
    qq('[data-passo]').forEach((b) => liga(b, !!v.arp.passos[+b.dataset.passo]));
    $('i-div').textContent = v.arp.div; $('i-modo').textContent = v.arp.modo; $('i-aoct').textContent = v.arp.oct;
    liga($('i-latch'), v.arp.latch);
    // EQ, preset, faixa
    const y = (db) => (14 - db).toFixed(1);
    $('i-eqcurva').setAttribute('points', `0,${y(v.eq.grave)} 30,${y(v.eq.grave)} 75,${y(v.eq.medio)} 120,${y(v.eq.agudo)} 150,${y(v.eq.agudo)}`);
    $('i-preset').textContent = todosPresets()[presetAtual]?.nome ?? 'sem preset';
    $('i-pads-txt').textContent = v.chop ? 'PADS: FATIAS DO CHOP' : 'PADS: KIT ATUAL';
  }
  function pintar() {
    if (!v.aberto) return;
    if (estado.base !== baseTeclado) construirTeclado();
    if (sujo) { pintarControles(); if (aba === 'OSC' && !painel) pintarOsc(); }
    if (ondaSuja) pintarOnda();
    if (oscSuja && aba === 'OSC' && !painel) pintarOsc();
    for (const t of teclado.children) { const n = +t.dataset.nota; t.classList.toggle('on', estado.teclas.has(n) || acesas.has(n)); }
  }

  /* ---------- trocar de tela ---------- */
  function ajustarEscala() {
    const h = document.querySelector('header').offsetHeight;
    raiz.style.zoom = Math.max(0.5, Math.min(2, window.innerWidth / 1240, (window.innerHeight - h) / 900));
    ondaSuja = true;
  }
  window.addEventListener('resize', ajustarEscala);
  function abrir(sim) {
    pararArp(); presasTeclas.clear(); latchVazio = true;
    v.aberto = sim; salvar();
    document.body.classList.toggle('em-instrumento', sim);
    raizSec.hidden = !sim;
    for (const [id, on] of [['ver-instrumento', sim], ['ver-controladora', !sim]]) { $(id).classList.toggle('ativo', on); $(id).setAttribute('aria-pressed', on); }
    som.definirInstrumento(sim);
    if (sim) ajustarEscala();
    sujo = true; marcar();
  }
  $('ver-instrumento').addEventListener('click', () => abrir(true));
  $('ver-controladora').addEventListener('click', () => abrir(false));

  /* ---------- arranque ---------- */
  /** Sons de partida: o banco de games renderizado aqui mesmo, para o instrumento nunca abrir mudo. */
  const TAXA_PARTIDA = 48000, NOTA_PARTIDA = 60;
  async function semear() {
    const k = BANCOS.findIndex((b) => b.nome.startsWith('Games'));
    let primeiro = null;
    for (let i = BANCOS[k].de; i < (BANCOS[k + 1]?.de ?? TIMBRES.length); i++) {
      const off = new OfflineAudioContext(1, TAXA_PARTIDA * 4, TAXA_PARTIDA), motor = criarMotor(off);
      motor.sintetizador.definirTimbre(i);
      motor.sintetizador.tocar(NOTA_PARTIDA, 100, 0.005);
      motor.sintetizador.soltar(NOTA_PARTIDA, 2);
      const b = await off.startRendering();
      const salvo = await guardarForjado(TIMBRES[i].nome, paraWav(aparar(b.getChannelData(0), TAXA_PARTIDA), TAXA_PARTIDA), NOTA_PARTIDA, null);
      primeiro = primeiro || salvo;
    }
    return primeiro;
  }
  async function iniciarBiblioteca() {
    forjando = true; sujo = true; marcar();
    try {
      let sons = await listar(), inicial = null;
      if (!sons.length && !v.semeado) {
        // sem som nenhum, o que se mexeu no painel nunca soou: começa dos valores de fábrica
        const { aberto } = v;
        v = validarInstrumento(null); v.aberto = aberto;
        som.sampler?.definirTudo(v);
        inicial = await semear();
        sons = await listar();
      }
      v.semeado = true; salvar();
      if (!inicial && v.somId) inicial = await ler(v.somId);
      if (!inicial && sons.length) inicial = await ler(sons[0].id);
      if (inicial) aplicarSom(inicial);
      else { v.somId = null; salvar(); }
    } catch (e) { mostrarErro(`não consegui abrir os sons: ${e.message}`); } finally { forjando = false; sujo = true; marcar(); }
  }
  abrir(v.aberto);
  iniciarBiblioteca();

  return {
    pintar, tecla,
    get aberto() { return v.aberto; },
    get valores() { return cl(v); },
    get som() { return som_; },
    get cortes() { return cortes; },
    /** K1 a K8 com esta tela aberta. */
    knob(i, valor) { const c = MAPA_K[i]; if (c) definir(c, deKnob(c, valor)); },
    /** Pad com a tela aberta. true = tocou uma fatia; false = segue para o kit. */
    pad(i, velo) { return v.aberto && v.chop ? tocarFatia(i, velo) : false; },
    /** O motor nasce junto com o som, no clique de "Ligar som": recebe aqui o que já estava escolhido. */
    aoLigar() {
      const s = som.sampler; if (!s) return;
      s.definirTudo(v);
      if (som_) s.carregar(som_.buffer);
      aplicarTextura();
      som.definirInstrumento(v.aberto);
    },
  };
}
