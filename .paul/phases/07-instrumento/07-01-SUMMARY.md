---
phase: 07-instrumento
plan: 01
subsystem: audio, ui
tags: [web-audio, indexeddb, sampler]
provides:
  - Tela do instrumento da maquete aprovada
  - Sampler de 8 vozes com sons importados
affects: [07-02, 07-03, 07-04, 07-05]
key-files:
  created: [sampler.js, sampler-calculos.js, biblioteca.js, tela-instrumento.js, instrumento.css, fontes/]
  modified: [index.html, app.js, som.js, tools/selftest.mjs, LEIA-ME.md, .paul/PROJECT.md]
key-decisions:
  - "Com a tela do instrumento aberta, teclas, knobs e joystick mandam no sampler; os pads ficam no kit atual"
  - "O programa não traz nenhum sample; os sons importados ficam só no navegador"
  - "A página abre na tela do instrumento"
completed: 2026-11-02
description: "Tela do instrumento e sampler tocável: importar um som, ver a onda e tocar nas teclas com envelope, filtro, drive, delay e reverb"
type: Summary
about: "mpk-mini"
---

# Fase 7, Plano 01: Tela e sampler

**Felipe importa um som próprio, vê a forma de onda e toca nas teclas, com a aba Sampler inteira, K1 a K8 e o joystick.**

Aprovado por Felipe em 2026-11-02, junto com o 07-02. Commit `0fcd3aa`, o mesmo do 07-02: os dois planos ficaram juntos porque ele pediu o CRAFT antes de aprovar este.

## Critérios de aceitação

| Critério | Status | Evidência |
|----------|--------|-----------|
| AC-1: Tela da maquete | Pass | Conferida em captura, nas larguras 1400 e 1000. Os botões "em breve" estão desabilitados; o selftest não cobre layout |
| AC-2: Importar | Pass | WAV, MP3, OGG e FLAC por botão; FLAC também arrastando. Arquivo corrompido e som de 31 s dão mensagem e mantêm o anterior. Som e ajustes voltam ao recarregar |
| AC-3: Tocar | Pass | Som em C4: C4 261,6 Hz, G4 392 Hz, C5 523,2 Hz. 12 notas ficam em 8 vozes. Cauda −180 dB 2 s depois de soltar |
| AC-4: Controles | Pass | Cada controle mudou o render medido; NORM −1,00 dB no buffer; K1 a K8 por MIDI injetado |
| AC-5: O que existe | Pass, com ressalva | Teclas voltam ao timbre e `mpk.estado` mantém o conteúdo. Picos iguais só nos sons sem ruído: ver abaixo |
| AC-6: Nível e testes | Pass | Nota com NORM −5,79 dB; acorde de 8 notas −0,14 dB; selftest aprova |

A ressalva do AC-5: timbres e peças com ruído variam até 1,9 dB entre duas renderizações do próprio código antigo, e até 3,5 dB antes e depois (palma 808), então a comparação de picos não prova nada neles. `sintetizador.js`, `bateria.js`, `timbres.js` e `kits.js` não mudaram.

Os testes usaram MIDI injetado e mouse real por CDP, sem a MPK física.

## Desvios

| Desvio | Motivo |
|--------|--------|
| Joystick para baixo também soma agudos saturados | Com o filtro todo aberto, que é o padrão, abrir o filtro não mudaria nada |
| `biblioteca.js` decodifica sempre a 48 kHz; a taxa mostrada vem do cabeçalho do arquivo | O AudioContext só nasce no clique de "Ligar som", e a onda precisa aparecer antes |
| Página abre no instrumento; a tela cresce até 2× | Ele disse "ta abrindo a interface antiga" |
| Baleia mais clara e 6 colunas mais curta que na maquete | Quase sumia entre as rochas |
| Rodinha nos knobs e fontes copiadas em `fontes/` com as licenças OFL | Paridade com a controladora; funciona sem internet |

## Próximo

07-02 (CRAFT), já feito.

---
*Fase: 07-instrumento, Plano: 01. Concluído em 2026-11-02*
