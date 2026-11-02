---
description: "MPK mini — marcos e fases"
type: Roadmap
about: "mpk-mini"
---

# Rumo: MPK mini

## Visão geral

Primeiro marco: tocar. A controladora aparece na tela e cada controle faz alguma coisa; as teclas tocam
sintetizadores clássicos e os pads tocam 808 e 909. Segundo marco: a drum machine.

## Marco atual

**v0.1 Tocar** (v0.1.0)
Status: Em andamento
Fases: 4 de 5 concluídas (Fase 5 acrescentada em 2026-10-28 a pedido do Felipe; marco pendente da escuta dele)

## Fases

| Fase | Nome | Planos | Status | Concluída |
|------|------|--------|--------|-----------|
| 1 | Controladora na tela | 1 | Concluída | 2026-10-28 |
| 2 | Timbres clássicos nas teclas | 2 | Concluída | 2026-10-28 |
| 3 | Bateria nos pads | 2 | Concluída | 2026-10-28 |
| 4 | Acabamento | 1 | Concluída | 2026-10-28 |
| 5 | Estilos: forró, cumbia e samba | 4 | Em andamento | — |
| 6 | Games anos 90 (pedido em 2026-11-02) | 1 | No checkpoint | — |
| 7 | Instrumento: sampler, CRAFT e osciladores | 5 | Concluída | 2026-11-02 |

## Detalhe das fases

### Fase 1: Controladora na tela

**Objetivo:** a página detecta a MPK mini 3, espelha todos os controles na tela e já faz um som provisório, para
provar o caminho MIDI → tela → áudio.
**Depende de:** nada
**Pesquisa:** não precisa (mapa já medido em 2026-10-27)

**Escopo:**
- Esqueleto: página, servidor local, desenho da controladora (teclas, pads com banco, knobs, joystick)
- Web MIDI: detecção, hot-plug, parser, mapa medido, modo "aprender", injeção de mensagens para teste
- Som provisório: um sintetizador simples e um estalo nos pads, só para ouvir a latência
- Conferência com a controladora real (banco B, oct, arp)

**Planos:**
- [x] 01-01: Controladora na tela com som provisório (2026-10-28)

### Fase 2: Timbres clássicos nas teclas

**Objetivo:** 8 timbres de sintetizador clássico nas teclas, com knobs, pitch bend e modulação funcionando.
**Depende de:** Fase 1
**Pesquisa:** pouca (receitas de síntese subtrativa e FM são conhecidas)

**Escopo:**
- Motor de síntese polifônico: osciladores, filtro, envelopes, LFO, saturação leve
- Timbres: baixo Moog, lead 303, pad Juno, strings, piano elétrico (FM), órgão, brass, pluck
- Knobs → cutoff, ressonância, ataque, decaimento, sustain, release, LFO, volume
- Troca de timbre pela controladora (a definir no plano: pads do banco B com shift na tela, ou PROG SELECT)

**Planos:**
- [x] 02-01: Motor de síntese e 4 timbres (2026-10-28)
- [x] 02-02: Mais 4 timbres, soltar tudo e demos (2026-10-28)

### Fase 3: Bateria nos pads

**Objetivo:** kits 808 e 909 nos pads, sintetizados, com velocidade e knobs de afinação e decaimento.
**Depende de:** Fase 1 (Fase 2 só para o motor compartilhado)
**Pesquisa:** pouca (io-808 e Driftbox como referência)

**Escopo:**
- Kit 808: bumbo, caixa, palmas, chimbal fechado e aberto, tom, cowbell, prato
- Kit 909: bumbo, caixa, palmas, chimbal fechado e aberto, tom, ride, crash
- Choke do chimbal aberto pelo fechado; FULL LEVEL e NOTE REPEAT da própria MPK funcionando
- Knobs em foco na bateria: afinação, decaimento, tom, volume por peça

**Planos:**
- [x] 03-01: Kit 808 (2026-10-28)
- [x] 03-02: Kit 909 e knobs da bateria (2026-10-28)

### Fase 4: Acabamento

**Objetivo:** abrir e tocar sem pensar: estado guardado, latência medida, LEIA-ME.
**Depende de:** Fases 2 e 3
**Pesquisa:** não precisa

**Escopo:**
- Guardar timbre, kit e knobs entre sessões
- Medir latência e mostrar; checar que não há cliques nem vozes presas
- LEIA-ME em português, repositório no GitHub

**Planos:**
- [x] 04-01: Acabamento (2026-10-28); publicação no GitHub fica com o Felipe

### Fase 5: Estilos: forró, cumbia e samba

**Objetivo:** tocar forró, cumbia e samba (e suas variações) com os instrumentos certos nas teclas e nos pads.
A pessoa escolhe um **estilo** pronto (um clique põe o timbre nas teclas e o kit nos pads) ou **monta**: qualquer
timbre com qualquer kit, e um kit próprio escolhendo a peça de cada pad.
**Depende de:** Fases 2, 3 e 4 (motores e persistência)
**Pesquisa:** pouca (acústica de cada instrumento vira números na receita)

**Escopo:**
- Teclas, banco 2 "Brasil e América Latina": Sanfona, Pífano, Acordeón vallenato, Gaita colombiana, Guitarra
  chicha, Órgão sonidero, Cavaquinho, Violão de 7 cordas
- Pads, kits 3–5: Forró (zabumba, bacalhau, triângulo aberto/fechado, pandeiro, agogô, ganzá), Cumbia (tambora,
  aro, llamador, alegre aberto/tapado, guacharaca, maracón, campana), Samba (surdo grave/resposta, caixa, repique,
  tamborim, pandeiro, agogô, cuíca)
- Motores ganham o que falta: ruído com envelope (sopro, fole, unha) e envelope de altura no sintetizador;
  membrana, metal, chocalho, raspador e fricção na bateria
- Faixa "Estilos" com as variações (forró pé-de-serra, de pífano, eletrônico; cumbia colombiana, chicha,
  sonidera; samba de roda, partido-alto, bossa): clique escolhe timbre + kit e mostra o BPM típico
- Kit montado: escolher a peça de cada pad entre todas as peças de todos os kits; guardado entre sessões
- LEIA-ME e selftest atualizados; demo WAV por instrumento e por estilo

**Planos:**
- [x] 05-01: Forró — motores (ruído, altura; membrana, metal, chocalho), Sanfona, Pífano, kit Forró, banco 2 na tela
- [ ] 05-02: Cumbia — Acordeón vallenato, Gaita, Guitarra chicha, Órgão sonidero, kit Cumbia (raspador)
- [x] 05-03: Samba — Cavaquinho, Violão de 7, kit Samba (fricção da cuíca) (2026-11-02, sem escuta)
- [x] 05-04: Estilos na tela, kit montado pad a pad, LEIA-ME (2026-11-02, sem escuta)

### Fase 7: Instrumento: sampler, CRAFT e osciladores

**Objetivo:** o instrumento inteiro pedido em 2026-11-02 a partir do plugin LEADR: funções e clima iguais, com nome e arte próprios. Maquete aprovada em `.paul/phases/07-instrumento/maquete-aprovada.dc.html`.
**Depende de:** Fase 6 (mesmos arquivos)
**Pesquisa:** o método de fusão do CRAFT se decide no 07-02; o vídeo só mostra que ele funde dois sons

**Planos:**
- [x] 07-01: Tela da maquete e sampler tocável na MPK (2026-11-02)
- [x] 07-02: CRAFT, CHAOS, MOD e biblioteca ONESHOTS (2026-11-02)
- [x] 07-03: Três osciladores com terrenos 3D, FM e SAMPLE↔SYNTH (2026-11-02)
- [x] 07-04: Chop nos pads, aba INST e os 6 blocos de efeito (2026-11-02)
- [x] 07-05: ARP de 16 passos, CHORD, presets, EQ, TAPE e STRETCH (2026-11-02)

## Marcos futuros

- **v0.2 Drum machine:** sequenciador de 16 passos nos pads (banco A + B), tempo com TAP, gravação ao vivo, swing.
- **Ideia anotada:** outros estilos no mesmo molde (chacarera e zamba argentinas, música andina com quena, zampoña e charango, candombe uruguaio).

---
*Criado: 2026-10-27*
*Última atualização: 2026-10-28*
