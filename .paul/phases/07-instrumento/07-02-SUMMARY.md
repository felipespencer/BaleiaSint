---
phase: 07-instrumento
plan: 02
subsystem: audio, ui
tags: [stft, indexeddb, sampler]
requires:
  - phase: 07-instrumento
    provides: sampler, biblioteca e tela do 07-01
provides:
  - CRAFT, MOD, CHAOS e o painel ONESHOTS
affects: [07-03, 07-04, 07-05]
key-files:
  created: [forja.js]
  modified: [biblioteca.js, sampler-calculos.js, tela-instrumento.js, instrumento.css, tools/selftest.mjs, LEIA-ME.md]
key-decisions:
  - "Fusão espectral de A para B, afinada na nota mais próxima, que vira o ROOT"
  - "MOD: o CRAFT usa o som carregado como A"
  - "Um som só funde com ele mesmo, invertido e uma oitava acima"
  - "STRETCH foi para o 07-05"
completed: 2026-11-02
description: "CRAFT funde dois sons da biblioteca num som novo e afinado, que entra nas teclas e fica guardado; com MOD, CHAOS e ONESHOTS"
type: Summary
about: "mpk-mini"
---

# Fase 7, Plano 02: CRAFT

**Um clique em CRAFT cria um som novo a partir de dois da biblioteca: começa com o ataque de um, termina com o corpo do outro, sai afinado, entra nas teclas e fica guardado.**

Aprovado por Felipe em 2026-11-02. Commit `0fcd3aa`. O método de fusão é decisão nossa, porque o reel só mostra dois sons virando um.

## Critérios de aceitação

| Critério | Status | Evidência |
|----------|--------|-----------|
| AC-1: Fusão | Pass | Selftest: energia dos dois, começa em A, termina em B, pico −1 dBFS, sem NaN, limite de 8 s, semente repetível, mudos dão erro legível |
| AC-2: Afinação | Pass | Selftest: A a 270 Hz vira nota 61 a menos de 10 cents; ruído não ganha altura. Só vale para o CRAFT: ver abaixo |
| AC-3: Na tela | Pass | Mouse real por CDP: indica "forjando…", mostra FORJADO com os nomes, o forjado toca e volta ao recarregar; sem som pede para importar; com MOD o carregado entra como A |
| AC-4: ONESHOTS | Pass | Lista com duração e marca FORJADO, carrega com um clique; um clique não apaga; apagar o carregado deixa sem som e sem voz presa |

Selftest: 180 conferências, zero falhas. 8 s de som forjam em 347 ms, com a maior trava da página em 51 ms.

## Desvios e limites

| Item | Detalhe |
|------|---------|
| STRETCH | Saiu do plano e passou para o 07-05: não foi pedido e exige um motor próprio |
| Aviso FORJADO | Cobria os ícones e bloqueava o ONESHOTS; o roteiro achou, e o aviso foi estreitado |
| CHAOS | Mediu 52 cents numa amostra. B invertido e intervalo sorteado confundem a medida; o CHAOS não promete afinação |
| Som mono | O forjado sai mono mesmo com originais em estéreo |
| Fim do som | Quando B acaba antes de A, resta A em nível baixo, com queda visível na onda |
| Nomes | Forjar um forjado encadeia nomes, como "serra + tom + serra + tom" |

## Correção depois do fechamento

Depois do primeiro "aprovado", Felipe disse "o teclado nao ta ligado". A biblioteca dele estava vazia: as teclas tocavam Pad Juno, e o painel e o CRAFT não tinham som. O instrumento passou a criar 8 sons de partida a partir do banco de games no primeiro uso, e os ajustes salvos voltaram ao padrão nesse momento. Ele aprovou de novo depois da correção. Selftest: 183 conferências, zero falhas.

## Próximo

07-03: três osciladores com terrenos 3D, FM e o lado SYNTH da mistura.

---
*Fase: 07-instrumento, Plano: 02. Concluído em 2026-11-02*
