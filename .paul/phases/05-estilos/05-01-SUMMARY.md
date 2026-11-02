---
phase: 05-estilos
plan: 01
completed: 2026-11-02
description: "Forró: Sanfona, Pífano e kit Forró; motores com ruído, altura, membrana, metal e chocalho; de quebra, joystick nos dois sentidos e controladora clicável"
type: Summary
about: "mpk-mini"
---

# Fase 5, Plano 01: Forró

**Sanfona e Pífano nas teclas e kit Forró nos pads. Fora do plano, o joystick passou a mudar o som nos dois sentidos e toda a controladora da tela ficou clicável.**

## Critérios de aceite

| Critério | Status | Observação |
|----------|--------|------------|
| AC-1: Ruído e altura no sintetizador | Passou | Selftest |
| AC-2: Membrana, metal, chocalho | Passou | Selftest |
| AC-3: Timbres e kit | **Passou, com ressalva** | As faixas de centroide foram escritas sem definir a medida. Medido: Sanfona 871 Hz, Pífano 534 Hz, abaixo da faixa escrita (900–2200 e 1200–3200). O Pífano é dominado pela fundamental, como uma flauta |
| AC-4: Bancos, kit 3, persistência | Passou | Selftest 96 |
| Checkpoint: Felipe toca e ouve | **Parcial** | Ele tocou e aprovou o joystick ("agora sim ta legal") e mandou seguir ("faz"), mas não confirmou Sanfona, Pífano e kit um a um |

## Desvios

- **Joystick (a pedido):** cima = vibrato de 70 cents + tremolo; baixo = `brilho`, que abre o filtro e soma os agudos de uma cópia saturada. Duas tentativas falharam antes: só abrir ou fechar o filtro não se ouve nos timbres de energia grave, e abafar ele reprovou ("só abaixa o volume").
- **Controladora clicável (a pedido):** `tela.js`. Teclas, pads, knobs, joystick e botões funcionam com o mouse, entrando pelo `midi.injetar`. Conferido com cliques reais, menos NOTE REPEAT segurado. Os botões valem para o que se toca na tela; a MPK física não muda. PROG SELECT na tela passa ao próximo timbre.
- **Compensação de nível do ruído** no motor, fora do plano; **joystick da MPK** regravado por SysEx em 2026-10-28 e de novo depois do update de firmware.

## Aprendizado

Em aba em segundo plano a tela não repinta: testar lendo `mpk.estado`, não o texto da página.

---
*Fase: 05-estilos, Plano: 01 · Concluído: 2026-11-02*
