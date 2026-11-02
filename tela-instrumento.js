// Tela do instrumento: a maquete aprovada, ligada ao sampler. Só o que funciona fica aceso; o resto diz "em breve".
import { CHAVE_INSTRUMENTO, MAPA_K, aparar, deKnob, nomeNota, paraKnob, picosDaOnda, processarCanais, textoDe, validarInstrumento } from './sampler-calculos.js';
import { apagar, guardarForjado, importar, ler, listar } from './biblioteca.js';
import { criarMotor } from './som.js';
import { BANCOS, TIMBRES } from './timbres.js';
import { escolherPar, forjar, nomeForjado, paraMono, paraWav, sorteador } from './forja.js';

const BREVE = 'disabled title="em breve"';
const ROTULO_K = { ataque: 'ATTACK', decaimento: 'DECAY', sustain: 'SUSTAIN', release: 'RELEASE', corte: 'CUTOFF', drive: 'DRIVE', delay: 'DELAY', reverb: 'REVERB' };
const PRETAS = [1, 3, 6, 8, 10, 13, 15, 18, 20, 22], BRANCAS = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
const INICIO_GIRO = -135, ARCO_GIRO = 270;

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
const icone = (n, attrs, classe = "ic") => `<button type="button" class="${classe}" ${attrs}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#ffd93b" stroke-width="1.5" aria-hidden="true"><path d="${IC[n]}"></path></svg>${n}</button>`;
const knob = (chave, rotulo, comValor = true) => `<div class="i-knobc"><span class="tt">${rotulo}</span><div class="kn" role="slider" tabindex="0" aria-label="${rotulo}" aria-valuemin="0" aria-valuemax="127" data-c="${chave}"><i></i></div>${comValor ? `<span class="vl" data-v="${chave}"></span>` : ''}</div>`;
const fader = (chave, rotulo) => `<label class="i-fader"><span class="tt">${rotulo}</span><input class="i-r" type="range" min="0" max="127" aria-label="${rotulo}" data-c="${chave}"><span class="vl" data-v="${chave}"></span></label>`;

function html() {
  return `<div class="i-raiz" id="i-raiz">
  <div class="i-titulo"><span class="luz"></span><span>BALEIASINT</span><span>|</span><span>INSTRUMENTO</span></div>
  <div class="i-cima">
    <div class="i-cena">${cenaSvg()}
      <div class="i-marca">BALEIASINT</div>
      <div class="i-col esq">${['PRESETS', 'CHORDS'].map((n) => icone(n, BREVE, 'ic breve')).join('')}${icone('ONESHOTS', 'id="i-oneshots" title="sons da biblioteca" aria-pressed="false"')}${['TEXTURES', 'HISTORY'].map((n) => icone(n, BREVE, 'ic breve')).join('')}</div>
      <div class="i-col dir">${['INST', 'ENV', 'CHOP', 'LINK'].map((n) => icone(n, BREVE, 'ic breve')).join('')}${icone('IMPORT', 'id="i-importar" title="importar um som"')}</div>
      <div class="i-forjado" id="i-forjado" role="status" hidden><b>FORJADO</b><span class="vl" id="i-pai-a"></span><span class="vl mais">+</span><span class="vl" id="i-pai-b"></span></div>
      <button type="button" class="i-craft" id="i-craft" title="funde dois sons da biblioteca num som novo">CRAFT<small id="i-craft-sub">um clique, um som novo</small></button>
      <div class="i-craft-sub"><button type="button" class="bt" id="i-mod" title="ligado: o CRAFT funde o som carregado com outro" aria-pressed="false">MOD</button><button type="button" class="bt ve" id="i-caos" title="a mesma fusão, sem juízo">CHAOS</button></div>
    </div>
    <div class="i-painel">
      <div class="i-abas">
        <button type="button" class="aba on" aria-current="true">SAMPLER</button>
        ${['OSC', 'INST', 'FX', 'ARP'].map((n) => `<button type="button" class="aba breve" ${BREVE}>${n}<small>em breve</small></button>`).join('')}
      </div>
      <div class="i-sons" id="i-sons" hidden>
        <div class="i-linha"><span class="tt">ONESHOTS</span><span class="i-espaco"></span><button type="button" class="bt am" id="i-importar3">IMPORTAR</button><button type="button" class="bt" id="i-fechar-sons">VOLTAR</button></div>
        <div class="caixa i-lista" id="i-lista"></div>
      </div>
      <div class="i-sampler" id="i-sampler">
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
            <button type="button" class="bt breve" ${BREVE}>STRETCH</button>
          </div>
        </div>
        <div class="i-controles">
          <div class="i-adsr">${knob('ataque', 'ATTACK')}${knob('decaimento', 'DECAY')}${knob('sustain', 'SUSTAIN')}${knob('release', 'RELEASE')}</div>
          <div class="caixa i-faders">${fader('pitch', 'PITCH')}${fader('corte', 'CUTOFF')}${fader('drive', 'DRIVE')}${fader('delay', 'DELAY')}${fader('reverb', 'REVERB')}</div>
        </div>
      </div>
    </div>
    <div class="i-dir">
      <div class="i-c">${knob('master', 'MASTER')}</div>
      <div class="i-breve" title="em breve"><div class="tt i-c">EQ</div><div class="caixa" style="height:40px"><svg width="100%" height="38" viewBox="0 0 150 38" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,20 150,20" fill="none" stroke="#7dff3c" stroke-width="2"></polyline></svg></div></div>
      <button type="button" class="bt breve" ${BREVE}>TAPE</button>
      <div class="tt i-c">FILTRO</div>
      <div class="caixa" style="height:64px"><svg width="100%" height="62" viewBox="0 0 150 62" preserveAspectRatio="none" role="img" aria-label="curva do filtro"><polyline id="i-filtrocurva" fill="none" stroke="#7dff3c" stroke-width="2"></polyline></svg></div>
      <div class="i-filtros">${['LP', 'BP', 'HP'].map((n) => `<button type="button" class="bt" data-filtro="${n}">${n}</button>`).join('')}</div>
      <div class="i-dois">${knob('corte', 'FREQ', false)}${knob('ressonancia', 'RES', false)}</div>
    </div>
  </div>
  <div class="i-baixo">
    <div class="i-fx"><div class="tt i-c">EFEITOS</div><div class="i-fxgrade">${['DELAY', 'REVERB', 'CHORUS', 'COMP', 'WIDE', 'FLANGER'].map((n) => `<button type="button" class="fxb breve" ${BREVE}><u></u>${n}</button>`).join('')}</div></div>
    <div class="i-teclas">
      <div class="i-linha">
        <button type="button" class="bt breve" ${BREVE} aria-label="preset anterior">◂</button>
        <div class="i-preset i-breve" title="em breve">presets em breve</div>
        <button type="button" class="bt breve" ${BREVE} aria-label="próximo preset">▸</button>
        <button type="button" class="bt am breve" ${BREVE}>SALVAR</button>
      </div>
      <div class="i-linha">
        <span class="tt">SAMPLE</span>
        <input class="i-r ver" type="range" min="0" max="127" aria-label="mistura sample e synth; o lado synth chega em breve" data-c="mistura" style="flex:1">
        <span class="tt" title="os osciladores chegam em breve">SYNTH <span class="i-breve">(em breve)</span></span>
      </div>
      <div class="i-tecl">
        <div class="i-tecl-lado"><button type="button" class="bt breve" ${BREVE}>CHORD</button><button type="button" class="bt breve" ${BREVE}>ARP</button></div>
        <div class="i-teclado" id="i-teclado"></div>
        <div class="i-tecl-lado"><span class="tt">OCT</span><span class="vl" style="font-size:24px" id="i-oct2"></span></div>
      </div>
    </div>
  </div>
  <div class="i-mpk">
    <div class="i-linha"><span class="tt am-t">NA MPK</span><span class="tt">PADS: KIT ATUAL</span><span class="tt">JOYSTICK: X DOBRA A ALTURA, CIMA VIBRATO, BAIXO ABRE O FILTRO</span></div>
    <div class="i-mpk-k">${MAPA_K.map((c, i) => `<div class="caixa"><span class="tt am-t">K${i + 1} ${ROTULO_K[c]}</span><span class="vl" data-v="${c}"></span></div>`).join('')}</div>
  </div>
</div>`;
}

export function ligarInstrumento({ $, midi, mapa, deducao, estado, som, marcar }) {
  const raizSec = $('instrumento');
  raizSec.innerHTML = html();
  const raiz = $('i-raiz');
  const v = (() => { try { return validarInstrumento(JSON.parse(localStorage.getItem(CHAVE_INSTRUMENTO))); } catch { return validarInstrumento(null); } })();
  let som_ = null;      // { id, nome, taxa, buffer }
  let sujo = true, ondaSuja = true, picos = null;

  /* ---------- estado e som ---------- */
  let timerSalvar = null;
  function salvar() {
    clearTimeout(timerSalvar);
    timerSalvar = setTimeout(() => { try { localStorage.setItem(CHAVE_INSTRUMENTO, JSON.stringify(v)); } catch { /* sem espaço: segue sem guardar */ } }, 300);
  }
  function definir(chave, valor) {
    v[chave] = valor;
    som.sampler?.definir(chave, valor);
    if (chave === 'reverso' || chave === 'norm') ondaSuja = true;
    sujo = true; salvar(); marcar();
  }
  function mostrarErro(msg) { const e = $('i-erro'); e.textContent = msg || ''; e.hidden = !msg; }
  function aplicarSom(s) {
    som_ = s; v.somId = s.id; ondaSuja = true; sujo = true;
    som.sampler?.soltarTudo();
    som.sampler?.carregar(s.buffer);
    if (s.root !== null && s.root !== undefined) definir('root', s.root);
    salvar(); marcar();
    if (!$('i-sons').hidden) pintarLista();
  }
  async function importarArquivo(arquivo) {
    if (!arquivo) return;
    mostrarErro('');
    try { aplicarSom(await importar(arquivo.name, await arquivo.arrayBuffer())); }
    catch (e) { mostrarErro(`${arquivo.name}: ${e.message}`); }
  }

  /* ---------- CRAFT ---------- */
  const TAXA_FORJA = 48000;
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
      if (!par) { fecharSons(); mostrarErro('importe ao menos um som para o CRAFT ter o que fundir'); return; }
      const [a, b] = await Promise.all(par.map(ler));
      if (!a || !b) throw new Error('um dos sons sumiu da biblioteca');
      const canais = (s) => paraMono(Array.from({ length: s.buffer.numberOfChannels }, (_, i) => s.buffer.getChannelData(i)));
      const r = await forjar(canais(a), canais(b), { taxa: a.buffer.sampleRate, semente: Math.floor(rngPar() * 2 ** 32), caos, mesmo: par[0] === par[1], ceder });
      const novo = await guardarForjado(nomeForjado(a.nome, b.nome), paraWav(r.amostras, a.buffer.sampleRate), r.root, par);
      aplicarSom(novo);
      mostrarForjado(a.nome, b.nome);
    } catch (e) { fecharSons(); mostrarErro(`o CRAFT falhou: ${e.message}`); }
    finally { forjando = false; sujo = true; marcar(); }
  }
  $('i-craft').addEventListener('click', () => craft(false));
  $('i-caos').addEventListener('click', () => craft(true));
  $('i-mod').addEventListener('click', () => definir('mod', !v.mod));

  /* ---------- ONESHOTS ---------- */
  const fmtDur = (d) => (d === null ? '' : `${d.toFixed(2).replace('.', ',')} s`);
  async function pintarLista() {
    const lista = $('i-lista'), sons = await listar();
    lista.textContent = '';
    if (!sons.length) { const p = document.createElement('div'); p.className = 'vl i-vaziol'; p.textContent = 'nenhum som ainda: importe um arquivo'; lista.append(p); return; }
    for (const s of sons) {
      const linha = document.createElement('div'); linha.className = 'i-som' + (som_ && som_.id === s.id ? ' atual' : '');
      const abre = document.createElement('button'); abre.type = 'button'; abre.className = 'abre'; abre.title = s.nome;
      const n = document.createElement('span'); n.className = 'n'; n.textContent = s.nome;
      const f = document.createElement('span'); f.className = 'tt am-t'; f.textContent = s.forjado ? 'FORJADO' : '';
      const d = document.createElement('span'); d.className = 'vl'; d.textContent = fmtDur(s.dur);
      abre.append(n, f, d);
      abre.addEventListener('click', async () => {
        try { const x = await ler(s.id); if (x) aplicarSom(x); else pintarLista(); } catch (e) { mostrarErro(`${s.nome}: ${e.message}`); fecharSons(); }
      });
      const x = document.createElement('button'); x.type = 'button'; x.className = 'bt'; x.textContent = 'APAGAR'; x.setAttribute('aria-label', `apagar ${s.nome}`);
      let armado = null;
      x.addEventListener('click', async () => {
        if (!armado) { x.textContent = 'CERTEZA?'; x.classList.add('ve'); armado = setTimeout(() => { armado = null; x.textContent = 'APAGAR'; x.classList.remove('ve'); }, 3000); return; }
        clearTimeout(armado);
        await apagar(s.id);
        if (som_ && som_.id === s.id) {
          const resto = await listar();
          const proximo = resto.length ? await ler(resto[0].id) : null;
          if (proximo) aplicarSom(proximo); else tirarSom();
        }
        pintarLista();
      });
      linha.append(abre, x); lista.append(linha);
    }
  }
  function tirarSom() {
    som_ = null; v.somId = null; ondaSuja = true; sujo = true;
    som.sampler?.soltarTudo(); som.sampler?.carregar(null);
    salvar(); marcar();
  }
  function fecharSons() {
    $('i-sons').hidden = true; $('i-sampler').hidden = false;
    $('i-oneshots').classList.remove('on'); $('i-oneshots').setAttribute('aria-pressed', 'false');
    ondaSuja = true; sujo = true; marcar();
  }
  $('i-oneshots').addEventListener('click', () => {
    if (!$('i-sons').hidden) { fecharSons(); return; }
    $('i-sons').hidden = false; $('i-sampler').hidden = true;
    $('i-oneshots').classList.add('on'); $('i-oneshots').setAttribute('aria-pressed', 'true');
    pintarLista();
  });
  $('i-fechar-sons').addEventListener('click', fecharSons);

  /* ---------- importar ---------- */
  const entrada = document.createElement('input');
  entrada.type = 'file'; entrada.accept = '.wav,.mp3,.ogg,.oga,.flac,audio/*'; entrada.hidden = true; entrada.id = 'i-arquivo';
  raiz.append(entrada);
  entrada.addEventListener('change', () => { importarArquivo(entrada.files[0]); entrada.value = ''; });
  for (const id of ['i-importar', 'i-importar2', 'i-importar3']) $(id).addEventListener('click', () => entrada.click());
  let arrastos = 0;
  raizSec.addEventListener('dragenter', (e) => { e.preventDefault(); arrastos++; raiz.classList.add('arrastando'); });
  raizSec.addEventListener('dragover', (e) => e.preventDefault());
  raizSec.addEventListener('dragleave', () => { if (--arrastos <= 0) { arrastos = 0; raiz.classList.remove('arrastando'); } });
  raizSec.addEventListener('drop', (e) => { e.preventDefault(); arrastos = 0; raiz.classList.remove('arrastando'); importarArquivo(e.dataTransfer.files[0]); });

  /* ---------- knobs e faders ---------- */
  const lerK = (c) => paraKnob(c, v[c]);
  raiz.querySelectorAll('.kn').forEach((el) => {
    const c = el.dataset.c; let inicioY = 0, inicioV = 0, preso = false;
    el.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; preso = true; inicioY = e.clientY; inicioV = lerK(c); el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus(); });
    el.addEventListener('pointermove', (e) => { if (preso) definir(c, deKnob(c, Math.min(127, Math.max(0, inicioV + ((inicioY - e.clientY) * 127) / 150)))); });
    const larga = () => { preso = false; };
    el.addEventListener('pointerup', larga); el.addEventListener('pointercancel', larga);
    el.addEventListener('dblclick', () => definir(c, validarInstrumento(null)[c]));
    el.addEventListener('wheel', (e) => { e.preventDefault(); definir(c, deKnob(c, lerK(c) + (e.deltaY < 0 ? 2 : -2))); }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (d) { e.preventDefault(); definir(c, deKnob(c, lerK(c) + d)); }
    });
  });
  raiz.querySelectorAll('input.i-r').forEach((el) => el.addEventListener('input', () => definir(el.dataset.c, deKnob(el.dataset.c, +el.value))));
  raiz.querySelectorAll('[data-t]').forEach((el) => el.addEventListener('click', () => definir(el.dataset.t, !v[el.dataset.t])));
  raiz.querySelectorAll('[data-filtro]').forEach((el) => el.addEventListener('click', () => definir('filtro', el.dataset.filtro)));
  const passo = (id, chave, d, min, max) => $(id).addEventListener('click', () => definir(chave, Math.min(max, Math.max(min, v[chave] + d))));
  passo('i-oct-menos', 'oct', -1, -3, 3); passo('i-oct-mais', 'oct', 1, -3, 3);
  passo('i-root-menos', 'root', -1, 0, 127); passo('i-root-mais', 'root', 1, 0, 127);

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
  const vel = (e, el) => { const r = el.getBoundingClientRect(); return Math.round(50 + 77 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))); };
  let notaPresa = null;
  teclado.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-nota]'); if (!el || e.button !== 0) return;
    if (!$('bt-som').classList.contains('ligado')) $('bt-som').click();
    e.preventDefault();
    notaPresa = +el.dataset.nota; enviar([0x90 | canal(), notaPresa, vel(e, el)]);
  });
  window.addEventListener('pointermove', (e) => {
    if (notaPresa === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#i-teclado [data-nota]'); if (!el) return;
    const n = +el.dataset.nota; if (n === notaPresa) return;
    enviar([0x80 | canal(), notaPresa, 0]); notaPresa = n; enviar([0x90 | canal(), n, vel(e, el)]);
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
    const x = (Math.log(v.corte / 40) / Math.log(500)) * 150, q = Math.min(12, (v.ressonancia - 0.7) * 1.2);
    const f = (n) => Math.max(0, Math.min(150, n)).toFixed(1);
    if (v.filtro === 'LP') return `0,22 ${f(x - 18)},22 ${f(x)},${(22 - q).toFixed(1)} ${f(x + 34)},60`;
    if (v.filtro === 'HP') return `${f(x - 34)},60 ${f(x)},${(22 - q).toFixed(1)} ${f(x + 18)},22 150,22`;
    return `${f(x - 40)},60 ${f(x)},${(16 - q).toFixed(1)} ${f(x + 40)},60`;
  }
  function pintarOnda() {
    const cv = $('i-canvas'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    ondaSuja = false;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    if (!som_) { picos = null; return; }
    const brutos = Array.from({ length: som_.buffer.numberOfChannels }, (_, i) => som_.buffer.getChannelData(i));
    picos = picosDaOnda(processarCanais(brutos, v)[0], cv.width);
    g.fillStyle = '#c8ff3c';
    picos.forEach(([min, max], x) => {
      const a = (1 - max) * 0.5 * cv.height, b = (1 - min) * 0.5 * cv.height;
      g.fillRect(x, a, 1, Math.max(1, b - a));
    });
  }
  function pintarControles() {
    sujo = false;
    raiz.querySelectorAll('.kn').forEach((el) => {
      const c = el.dataset.c, k = lerK(c);
      el.firstElementChild.style.transform = `rotate(${INICIO_GIRO + (ARCO_GIRO * k) / 127}deg)`;
      el.setAttribute('aria-valuenow', k); el.setAttribute('aria-valuetext', textoDe(c, v[c]));
    });
    raiz.querySelectorAll('input.i-r').forEach((el) => { const k = lerK(el.dataset.c); if (+el.value !== k) el.value = k; });
    raiz.querySelectorAll('[data-v]').forEach((el) => { const t = textoDe(el.dataset.v, v[el.dataset.v]); if (el.textContent !== t) el.textContent = t; });
    raiz.querySelectorAll('[data-t]').forEach((el) => { el.classList.toggle('on', v[el.dataset.t]); el.setAttribute('aria-pressed', v[el.dataset.t]); });
    raiz.querySelectorAll('[data-filtro]').forEach((el) => { el.classList.toggle('on', v.filtro === el.dataset.filtro); el.setAttribute('aria-pressed', v.filtro === el.dataset.filtro); });
    $('i-oct').textContent = $('i-oct2').textContent = v.oct > 0 ? `+${v.oct}` : v.oct;
    $('i-root').textContent = nomeNota(v.root);
    $('i-envcurva').setAttribute('points', curvaEnv());
    $('i-filtrocurva').setAttribute('points', curvaFiltro());
    $('i-nome').textContent = som_ ? som_.nome : forjando ? 'preparando sons…' : 'nenhum som';
    $('i-nome').title = som_ ? som_.nome : '';
    $('i-taxa').textContent = som_ && som_.taxa ? `${(som_.taxa / 1000).toFixed(1).replace('.0', '')}K` : '';
    $('i-dur').textContent = som_ ? `${som_.buffer.duration.toFixed(2).replace('.', ',')} S` : '';
    $('i-vazio').hidden = !!som_;
    $('i-mod').classList.toggle('am', v.mod); $('i-mod').setAttribute('aria-pressed', v.mod);
    $('i-craft').disabled = $('i-caos').disabled = forjando;
    $('i-craft-sub').textContent = forjando ? 'forjando…' : 'um clique, um som novo';
  }
  function pintar() {
    if (!v.aberto) return;
    if (estado.base !== baseTeclado) construirTeclado();
    if (ondaSuja) pintarOnda();
    if (sujo) pintarControles();
    for (const el of teclado.children) el.classList.toggle('on', estado.teclas.has(+el.dataset.nota));
  }

  /* ---------- trocar de tela ---------- */
  function ajustarEscala() {
    const h = document.querySelector('header').offsetHeight;
    raiz.style.zoom = Math.max(0.5, Math.min(2, window.innerWidth / 1240, (window.innerHeight - h) / 900));
    ondaSuja = true;
  }
  window.addEventListener('resize', ajustarEscala);
  function abrir(sim) {
    v.aberto = sim; salvar();
    document.body.classList.toggle('em-instrumento', sim);
    raizSec.hidden = !sim;
    $('ver-instrumento').classList.toggle('ativo', sim); $('ver-instrumento').setAttribute('aria-pressed', sim);
    $('ver-controladora').classList.toggle('ativo', !sim); $('ver-controladora').setAttribute('aria-pressed', !sim);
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
    const banco = BANCOS[BANCOS.length - 1];
    let primeiro = null;
    for (let i = banco.de; i < TIMBRES.length; i++) {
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
        Object.assign(v, validarInstrumento(null), { aberto });
        som.sampler?.definirTudo(v);
        inicial = await semear();
        sons = await listar();
      }
      v.semeado = true; salvar();
      if (!inicial && v.somId) inicial = await ler(v.somId);
      if (!inicial && sons.length) inicial = await ler(sons[0].id);
      if (inicial) aplicarSom(inicial);
      else { v.somId = null; salvar(); }
    } catch (e) { mostrarErro(`não consegui abrir os sons: ${e.message}`); }
    finally { forjando = false; sujo = true; marcar(); }
  }
  abrir(v.aberto);
  iniciarBiblioteca();

  return {
    pintar,
    get aberto() { return v.aberto; },
    get valores() { return { ...v }; },
    get som() { return som_; },
    /** K1 a K8 com esta tela aberta. */
    knob(i, valor) { const c = MAPA_K[i]; if (c) definir(c, deKnob(c, valor)); },
    /** O sampler nasce junto com o som, no clique de "Ligar som": recebe aqui o que já estava escolhido. */
    aoLigar() {
      const s = som.sampler; if (!s) return;
      s.definirTudo(v);
      if (som_) s.carregar(som_.buffer);
      som.definirInstrumento(v.aberto);
    },
  };
}
