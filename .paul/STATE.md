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
Fase: 4 de 4 (Acabamento) — Concluída
Plano: 04-01 unificado
Status: Todas as 4 fases feitas e testadas por injeção; falta a escuta e o teste físico do Felipe para fechar o marco
Última atividade: 2026-10-28 (madrugada) — 04-01 unificado (persistência, estresse, LEIA-ME); 6 commits locais

Progresso:
- Marco: [██████████] 100% (pendente a escuta do Felipe)
- Fase 1: [██████████] 100% ✓
- Fase 2: [██████████] 100% ✓
- Fase 3: [██████████] 100% ✓
- Fase 4: [██████████] 100% ✓

## Posição no ciclo

```
PLAN ──▶ APPLY ──▶ UNIFY
  ✓        ✓        ✓     [04-01 fechado; próximo: /paul:complete-milestone depois da escuta do Felipe]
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

Última sessão: 2026-10-28 (madrugada, sessão autônoma autorizada)
Parou em: v0.1 inteiro construído; demos de 8 timbres e 2 kits enviados ao Felipe pelo celular
Próxima ação: Felipe ouve os demos e testa na MPK (PROG CHANGE + pad, CC + pad, knobs com foco); ajustes de gosto;
  /paul:complete-milestone; publicar no GitHub (passo dele); depois /paul:milestone v0.2 Drum machine
Como abrir: node servir.mjs → http://localhost:9346 e "Ligar som" (o Chrome pergunta a permissão de MIDI no clique)
Arquivo de retomada: .paul/phases/01-controladora-na-tela/01-01-PLAN.md

---
*STATE.md — atualizado a cada ação significativa*
