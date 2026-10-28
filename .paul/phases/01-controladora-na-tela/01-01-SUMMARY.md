---
phase: 01-controladora-na-tela
plan: 01
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 01-01 — Controladora na tela com som provisório

## O que foi feito

- `servir.mjs`: servidor estático do Node (porta 9346, ou a que vier no argumento), sem cache.
- `index.html` + `estilo.css` + `app.js`: a MPK mini 3 desenhada na disposição da foto: joystick, ARPEGGIATOR (ON/OFF,
  TAP TEMPO), OCT −/+, FULL LEVEL, NOTE REPEAT, 8 pads (5–8 em cima), visor espelhando o OLED, PAD CONTROLS
  (BANK A/B, CC, PROG CHANGE, PROG SELECT), 8 knobs com arco e rótulo do arpejador, rótulos do arpejador em cima
  das 25 teclas, teclado C3–C5 que desloca com a oitava. Pintura só no requestAnimationFrame.
- `mensagens.js`: decodificador MIDI puro. `mapa.js`: mapa medido (MinorPads) → eventos de controle; janela de
  oitava; banco B registrado sozinho; modo aprender; localStorage; exportar/restaurar.
- `deducao.js`: estado dos botões locais deduzido do fluxo (oitava, banco, FULL LEVEL, CC, PROG CHANGE, ARP com
  divisão, NOTE REPEAT). `midi.js`: Web MIDI com hot-plug e injeção. `som.js`: sintetizador provisório de 8 vozes
  e estalo nos pads, latência na tela.
- `tools/selftest.mjs`: 52 conferências em Node (APROVADO). `LEIA-ME.md`.

## Conferido

- Node: selftest 52/52.
- Chrome, por injeção: teclas, 8 vozes com roubo, pads, knobs, joystick, oitava (−1 e +1), arp "1/16", FULL
  LEVEL, CC, PROG CHANGE, banco B registrado, aprender com clique real e persistência, restaurar. Áudio confirmado
  por AnalyserNode. Latência 10 ms base, 40 ms saída, 48 kHz.
- Felipe, com a MPK real (2026-10-28, checkpoint aprovado): teclas até oct +2, knobs, joystick, modo CC dos pads
  (CC 20–27, canal 10), arp detectado. Não relatou controle sem reflexo.

## Medições novas

- Pads em modo CC mandam CC 20–27 no canal 10 (pad 2 = CC 21 visto).
- Banco B: nada registrado no teste; ou não foi tocado, ou manda as mesmas notas do banco A. Fica o registro
  automático.

## Decisões

- O Chrome só mostra a pergunta de permissão de MIDI dentro de um gesto: o app pede de novo no clique "Ligar som".
- Pads acendem na tela por no mínimo 90 ms, para batida rápida aparecer.

## Desvios do plano

- Nenhum de escopo. Bug corrigido durante o apply: o evento "aprendido" saía com o nome do controle alvo.

## Pendências para as próximas fases

- Banco B continua "a medir" (registro automático segue ligado).
- Troca de timbre pela controladora: usar PROG CHANGE + pad (Program Change 0–7 no canal 10) e, para o kit,
  CC + pad (CC 20–27): mensagens já deduzidas, botões já na tela.
- `intervaloArp` fica no estado depois de o arp apagar (só cosmético).
