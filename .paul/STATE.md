---
description: "MPK mini — posição atual e contexto acumulado"
type: ProjectState
about: "mpk-mini"
---

# Estado do projeto

## Referência

Ver: .paul/PROJECT.md (atualizado 2026-10-27)

**Valor central:** Felipe liga a MPK mini 3, abre a página e toca na hora, com timbres clássicos, usando todos os
controles da controladora.
**Foco atual:** v0.1 Tocar, Fase 1 — Controladora na tela

## Posição atual

Marco: v0.1 Tocar
Fase: 4 de 4 (Acabamento) — Aplicando
Plano: 04-01 criado e em execução (autorização do Felipe em 2026-10-28 para seguir sozinho por ~4 h)
Status: Fases 1, 2 e 3 fechadas; 8 timbres e 2 kits com demos enviados; 04-01 em APPLY
Última atividade: 2026-10-28 (madrugada) — 03-02 unificado (909, foco dos knobs); plano 04-01 escrito

Progresso:
- Marco: [████████░░] 83%
- Fase 1: [██████████] 100% ✓
- Fase 2: [██████████] 100% ✓
- Fase 3: [██████████] 100% ✓
- Fase 4: [░░░░░░░░░░] 0%

## Posição no ciclo

```
PLAN ──▶ APPLY ──▶ UNIFY
  ✓        ◐        ○     [04-01 em execução, sem o Felipe (autorizado)]
```

## Contexto acumulado

### Decisões
- 2026-10-27: página web no Chrome (Web MIDI + Web Audio), sem Electron, sem dependência npm
- 2026-10-27: mapa medido na controladora real com uma sonda; modo "aprender" para quando o programa mudar
- 2026-10-27: timbres sintetizados em Web Audio, código próprio; io-808 e Driftbox (MIT) só como referência
- 2026-10-27: pads = bateria, teclas = sintetizador; drum machine fica para o v0.2

### Medições
- Controladora: Akai MPK mini 3 (USB VID 09E8, PID 0049), porta "MPK mini 3"
- Teclas ch1 48–72; pads banco A ch10 [45,47,48,50,52,53,55,57]; knobs CC 70–77; joystick X = pitch bend, Y = CC 1
- Banco B, oct e ARP: não medidos; vão para o checkpoint do 01-01
- Programa atual no visor: "MinorPads", BPM 120. 10 botões locais e visor OLED (foto em foto-mpk.jpg)

### Pendências
- Banco B: nada registrado no teste do Felipe (ou não tocou, ou manda as mesmas notas do A); registro automático segue
- Felipe ouvir os demos dos timbres (demos/*.wav) quando voltar; ele autorizou seguir sem esperar (2026-10-28)
- Decidir na Fase 2 como trocar de timbre pela controladora (pads do banco B com "shift" na tela, ou PROG SELECT)

### Bloqueios
Nenhum.

## Limites ativos

- Nada fora de Documentos/mpk-mini
- Sem timbre definitivo, sequenciador, samples, Electron ou dependência npm no 01-01

## Continuidade

Última sessão: 2026-10-27 (noite)
Parou em: checkpoint do 01-01 aberto; Felipe precisa testar na MPK e dizer as notas do banco B
Próxima ação: Felipe aprova o checkpoint (ou relata o que não refletiu); fixar banco B em mapa.js; depois /paul:unify
Como abrir: node servir.mjs → http://localhost:9346 (Chrome pergunta a permissão de MIDI no clique "Ligar som")
Arquivo de retomada: .paul/phases/01-controladora-na-tela/01-01-PLAN.md

---
*STATE.md — atualizado a cada ação significativa*
