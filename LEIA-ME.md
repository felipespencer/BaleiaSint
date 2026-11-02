# MPK mini

Instrumento para a Akai MPK mini 3: uma página no Chrome que recebe a controladora por Web MIDI e toca por Web Audio.
Teclas com 8 sintetizadores clássicos, 6 de forró e cumbia, 8 de games dos anos 90 e 2 de samba, pads com kits 808, 909, Forró, Cumbia, Samba e um que você monta, tudo sintetizado, e um sampler para os seus próprios sons, sem instalar nada
além do Node.

## Abrir

1. Ligue a MPK mini 3 no USB.
2. Na pasta do projeto: `node servir.mjs`
3. No Chrome: http://localhost:9346 e clique em **Ligar som**. Na primeira vez o Chrome pergunta a permissão de
   MIDI: permita. (O som só começa depois de um clique, regra do navegador.)

Tudo na tela é clicável, com ou sem a MPK: teclas (arrastar faz glissando), pads, knobs (arrastar ou rodinha), joystick (arrastar; volta ao centro ao soltar) e botões. Nas teclas e nos pads, clicar mais para baixo toca mais forte. Os botões valem para o que se toca na tela: BANK, OCT, FULL LEVEL, NOTE REPEAT (segure o pad), ARP (clique para montar o acorde), TAP TEMPO; CC faz os pads escolherem o kit e PROG CHANGE o timbre; PROG SELECT passa ao próximo timbre. A MPK física não muda por esses botões.

A tela espelha cada controle: teclas, pads (com o banco), knobs, joystick e os botões locais da MPK, que não mandam
MIDI mas têm o estado deduzido pelo que chega (oitava, banco, FULL LEVEL, CC, PROG CHANGE, arpejador com divisão,
NOTE REPEAT). O visor da tela espelha o OLED.

## Instrumento

O botão **Instrumento**, no alto da página, abre a tela do sampler. Na primeira vez ela já vem com 8 sons de partida, gerados na hora a partir dos timbres de games do próprio programa, e o CRAFT já tem o que fundir. Para usar os seus, clique em **IMPORT** ou arraste um arquivo WAV, MP3, OGG ou FLAC de até 30 s. O programa não traz nenhum sample de terceiros.

Com essa tela aberta:

- As teclas e o joystick mandam no sampler; os pads continuam tocando o kit atual. Se você apagar todos os sons, as teclas voltam a tocar o timbre atual.
- K1 a K8 são ATTACK, DECAY, SUSTAIN, RELEASE, CUTOFF, DRIVE, DELAY e REVERB. Na tela, os knobs giram arrastando na vertical, com a rodinha ou com as setas; duplo clique volta ao padrão.
- ROOT é a nota em que o som toca na altura original. OCT e PITCH deslocam tudo.

**CRAFT** funde dois sons da sua biblioteca num som novo, que já vem afinado, entra nas teclas e fica guardado: começa com o ataque de um e termina com o corpo do outro. Com **MOD** ligado, um dos dois é o som carregado. **CHAOS** faz a mesma fusão de um jeito bem menos comportado. **ONESHOTS** lista os sons: um clique carrega, e APAGAR pede confirmação.

A barra SAMPLE ↔ SYNTH mistura o som carregado com os osciladores. As abas:

- **SAMPLER:** envelope, LOOP, REVERSE, NORM, STRETCH (×2 e ×4, sem mudar a altura), PITCH, filtro e envios.
- **OSC:** três osciladores com 12 ondas, desenhadas como terrenos. A linha amarela é a POSITION. Fader com GROUP mexe nos três; PITCH LINK faz o mesmo só com o PITCH. FM faz o B modular o A. Os pontos do envelope se arrastam.
- **INST:** CHOP corta o som em 8 fatias pelos ataques e põe nos pads; VOZES, POLY/MONO, GLIDE, sensibilidade à velocidade e alcance do BEND.
- **FX:** delay, reverb, chorus, comp, wide e flanger, com BYPASS.
- **ARP:** 16 passos, divisão, modo, oitavas, swing, latch e BPM.

Em volta da cena: **PRESETS** (8 de fábrica, e SALVAR guarda os seus), **CHORDS** (tipo de acorde), **TEXTURES** (fundo enquanto há nota presa), **HISTORY** (volta a um estado anterior, até recarregar a página) e **LINK** (copia um link com os ajustes, sem o som).

**Controladora** volta à tela de sempre, com o timbre e os ajustes de antes.

Os sons importados ficam guardados só neste navegador, sem ir para o servidor nem para o repositório. Apagar os dados do site apaga os sons.

## Timbres das teclas

| Pad (com PROG CHANGE) | Timbre |
|---|---|
| 1 | Baixo Moog (mono, glide) |
| 2 | Pad Juno |
| 3 | Piano elétrico (FM, tine, tremolo) |
| 4 | Órgão (drawbars, percussão) |
| 5 | Lead 303 (mono, glide, acid) |
| 6 | Strings |
| 7 | Brass |
| 8 | Pluck |

Para trocar pela MPK: aperte **PROG CHANGE** e bata no pad do número. Ou clique na faixa "Timbre das teclas".
Joystick: X curva a altura (±2 semitons), Y para cima põe vibrato e tremolo, Y para baixo dá brilho. Oitava: OCT −/+ da própria MPK.

## Kits dos pads

| Pad (com CC) | Kit |
|---|---|
| 1 | 808 |
| 2 | 909 |

Para trocar pela MPK: aperte **CC** e bata no pad do número. Ou clique na faixa "Kit dos pads".
Peças, do pad 1 ao 8: bumbo, caixa, palmas, chimbal fechado, chimbal aberto, tom, cowbell (808) ou ride (909),
prato (808) ou crash (909). O chimbal fechado cala o aberto. FULL LEVEL e NOTE REPEAT da MPK funcionam normalmente.

## Estilos e kit Montado

A faixa **Estilos** escolhe timbre e kit de uma vez e mostra o BPM típico: forró, cumbia, samba e games. No kit **Montado**, cada pad toca a peça que você escolher, de qualquer kit; a escolha fica guardada.

## Knobs

Os knobs seguem a última coisa tocada:

| Knob | Depois de uma tecla (sintetizador) | Depois de um pad (bateria) |
|---|---|---|
| K1 | cutoff | afinação da peça (±12 semitons) |
| K2 | ressonância | decaimento da peça (×0,25 a ×4) |
| K3 | ataque | tom (cor) da peça |
| K4 | decaimento | nível da peça |
| K5 | sustain | afinação do kit |
| K6 | release | decaimento do kit |
| K7 | modulação (vibrato, chorus) | tom do kit |
| K8 | volume do timbre | volume do kit |

O knob físico é absoluto: ao trocar de timbre ou de peça a tela mostra o valor guardado em cinza e só aplica o
físico quando ele girar. Os valores ficam guardados por timbre e por peça, e voltam ao reabrir a página.

## Se o programa da MPK mudar

O mapa padrão é o programa **MinorPads** medido em 2026-10-27 (`mapa.js`). Para refazer um controle: clique em
**aprender**, depois no pad, knob, X ou Y na tela, e mexa nele na MPK. **exportar** baixa `mapa.json`,
**restaurar** volta ao medido. O banco B dos pads é registrado sozinho na primeira vez que aparece.

## Pânico e zerar

- Duplo clique em **som ligado**: solta todas as notas (ou tire e ponha o cabo: também solta).
- **zerar** no rodapé (dois cliques em 3 s): apaga timbre, kit, knobs e ajustes guardados.

## Demos e testes

```
node tools/selftest.mjs          # parser, mapa, dedução, receitas, persistência
```

No navegador, com o som ligado: `mpk.gravarDemos()` grava um WAV por timbre em `demos/`, `mpk.gravarDemoKit(0)` e
`mpk.gravarDemoKit(1)` gravam os kits; `mpk.injetar([0x90, 60, 100])` alimenta o mesmo caminho da porta real;
`mpk.renderizar(segundos, (motor) => {...})` renderiza fora do ar para medir.

## Arquivos

`index.html`, `estilo.css`, `app.js` (tela e ligação), `midi.js`, `mensagens.js`, `mapa.js`, `deducao.js`
(controladora), `som.js` (mestre, limitador), `sintetizador.js` + `timbres.js` (teclas), `bateria.js` + `kits.js`
(pads), `tela-instrumento.js` + `instrumento.css` + `sampler.js` + `sampler-calculos.js` + `biblioteca.js` + `forja.js` + `ondas.js` + `efeitos.js` (instrumento), `estilos.js` (estilos prontos), `estado.js` (persistência), `servir.mjs` (servidor), `tools/selftest.mjs`, `maquete.html` (a maquete
aprovada), `.paul/` (plano do projeto).

## Publicar no GitHub

Passo do Felipe: `gh repo create felipespencer/mpk-mini --public --source . --push` (ou criar o repositório no site
e `git remote add origin ...; git push -u origin master`). O histórico local já está em commits por fase.

## Próximo marco

v0.2 Drum machine: sequenciador de 16 passos nos pads, tempo com TAP, gravação ao vivo.
