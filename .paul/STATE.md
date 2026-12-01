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
**Foco atual:** Felipe pediu "quero que vc faça tudo depois eu vou editando" (2026-11-02): Fases 5, 6 e 7 construídas; falta ele ouvir e editar; depois v0.2 drum machine

## Posição atual

Fase 7 (Instrumento) concluída: 5 de 5 planos, branch fase-7-instrumento, 07-03-SUMMARY para os três últimos
05-03 e 05-04 (samba, estilos, kit Montado) feitos, 05-03-SUMMARY. Sem escuta: 05-02 (cumbia), 06-01 (games) e 05-03/04 seguem sem o ouvido dele. Harpa, Flauta e Pulso já têm ganho corrigido; WAVs em demos/ gerados

Marco: v0.1 Tocar
Fase: 5 de 7 (Estilos: forró, cumbia e samba) — Aplicando
Plano: 05-02 (Cumbia) — Tarefas 1, 2 e 3 feitas; no checkpoint final (Felipe toca e ouve). 05-01 (Forró) fechado, commit 2f39a2c
Status: APPLY no checkpoint human-verify. Quatro timbres (índices 10–13), kit Cumbia (índice 3), tipo raspador. Selftest 104 APROVADO. Commitado a pedido dele ("salva e fecha"), SEM a escuta: o checkpoint continua aberto, sem SUMMARY
Última atividade: 2026-11-02 — 05-02 aplicado. Ressalva de nível: Aro −17,1 dB e Alegre T −15,5 dB ficam abaixo da faixa −14 a −1 do AC-2, com nivel já em 1 (são batidas curtas; no kit Forró Bacalhau dá −20,4). Guacharaca: 7 subidas de 9 dentes no envelope RMS de 4 ms

Progresso:
- Marco: [████████░░] 80% (Fase 5 nova)
- Fase 1: [██████████] 100% ✓
- Fase 2: [██████████] 100% ✓
- Fase 3: [██████████] 100% ✓
- Fase 4: [██████████] 100% ✓
- Fase 5: [████░░░░░░] 40% (05-01 fechado; 05-02 no checkpoint)
- Fase 6: [████████░░] 80% (06-01 no checkpoint)
- Fase 7: [██████████] 100% ✓

## Posição no ciclo

```
PLAN ──▶ APPLY ──▶ UNIFY
  ✓        ◐        ○     [05-02 e 06-01 no checkpoint human-verify]
  ✓        ✓        ✓     [Fase 7 fechada]
```

## Contexto acumulado

### Decisões
- 2026-10-27: página web no Chrome (Web MIDI + Web Audio), sem Electron, sem dependência npm
- 2026-10-27: mapa medido na controladora real com uma sonda; modo "aprender" para quando o programa mudar
- 2026-10-27: timbres sintetizados em Web Audio, código próprio; io-808 e Driftbox (MIT) só como referência
- 2026-10-27: pads = bateria, teclas = sintetizador; drum machine fica para o v0.2
- 2026-10-28: Fase 5 organizada por estilo (forró, cumbia, samba), não por região: cada estilo = timbre nas teclas + kit nos pads; banco 2 de timbres (programas 8–15) e kits 3–5, sem mexer nos clássicos; a pessoa escolhe o estilo pronto ou monta (timbre × kit, e kit pad a pad no 05-04); sem samples
- 2026-10-28: repositório no GitHub chama BaleiaSint (felipespencer/BaleiaSint, público); a pasta local continua mpk-mini
- 2026-10-28: joystick Y da MPK regravado por SysEx nos 8 programas e na RAM: Dual CC, cima = CC 1 (vibrato), baixo = CC 2 (abre o filtro até 2 oitavas). Antes os dois sentidos eram CC 1 e a direção era indistinguível. Protocolo: query F0 47 7F 49 66 00 01 <prog> F7; resposta F0 47 00 49 67 <len> <prog> <245 bytes> F7; escrita F0 47 7F 49 64 <len+1> <prog> <dados> F7; prog 0 = RAM, 1–8 = slots; bytes 0x21 modo Y (0 bend, 1 single, 2 dual), 0x22 = CC de baixo, 0x23 = CC de cima (fonte: soyersoyer/sysex-controls, src/mpkmini3/amm3-joystick-page.ui; sentido medido pelo Felipe). O PROG SELECT recarrega o slot na RAM, por isso gravou-se nos 8

- 2026-11-02: pedido "quero o inteiro, com sampler e craft", a partir do plugin LEADR (reel do Gami): instrumento com sampler, CRAFT, 3 osciladores, chop nos pads, arpejador e 6 efeitos. Revoga "sem samples" para os sons que ele carregar; os timbres e kits continuam sintetizados. Funções e clima iguais, com nome e arte próprios. Maquete aprovada por ele em 2026-11-02: https://claude.ai/artifact/HVF9KJVpgBfYtyAtgAV5jj (cópia em .paul/phases/07-instrumento/maquete-aprovada.dc.html)
- 2026-11-02: Fase 6 (Games) aplicada depois do último registro deste arquivo: 06-01 commitado em 91447d8, sem WAVs e sem a escuta
- 2026-11-02: CRAFT é fusão espectral de A para B, afinada, com ROOT automático; MOD usa o som carregado como A; STRETCH foi para o 07-05 (detalhes em 07-02-SUMMARY)

- 2026-11-02: depois do "aprovado", ele disse "o teclado nao ta ligado". No Chrome dele a biblioteca estava vazia: as teclas tocavam Pad Juno (sintetizador, 1 voz, nível 0,034), e o painel e o CRAFT não tinham som nenhum. O instrumento passou a criar 8 sons de partida a partir do banco de games no primeiro uso. Correção posterior ao fechamento do 07-01 e do 07-02, e a primeira aprovação veio antes de ele ter ouvido um som no sampler; ele aprovou de novo depois da correção

### Medições
- Controladora: Akai MPK mini 3 (USB VID 09E8, PID 0049), porta "MPK mini 3"
- Teclas ch1 48–72; pads banco A ch10 [45,47,48,50,52,53,55,57]; knobs CC 70–77; joystick X = pitch bend, Y = CC 1
- Banco B, oct e ARP: não medidos; vão para o checkpoint do 01-01
- Programa atual no visor: "MinorPads", BPM 120. 10 botões locais e visor OLED (foto em foto-mpk.jpg)

### Pendências
- Banco B: nada registrado no teste do Felipe (ou não tocou, ou manda as mesmas notas do A); registro automático segue
- Mapa do joystick: `mapa.js` ganhou `ccBaixo` (2) e `sentido` no evento; `sintetizador.abrir()`; selftest cobre CC 1 e CC 2. Fora do plano 05-01: registrar no UNIFY
- Felipe ouvir os demos dos timbres (demos/*.wav) quando voltar; ele autorizou seguir sem esperar (2026-10-28)
- Decidir na Fase 2 como trocar de timbre pela controladora (pads do banco B com "shift" na tela, ou PROG SELECT)

### Desvios do 05-01 (para o UNIFY)
- 2026-11-02: pedido "quero que os botoes la sejam clicaveis": tela.js novo; teclas, pads, knobs, joystick e todos os botões funcionam com o mouse, pelo mesmo caminho do MIDI (midi.injetar). Conferido com cliques reais, menos NOTE REPEAT segurado (evento sintético). Botões valem para o que se toca na tela; a MPK física não muda. PROG SELECT na tela passa ao próximo timbre. Em aba em segundo plano a tela não repinta: testar lendo mpk.estado
- 2026-11-02: "o manchezinho vermelho ainda tem um lado que nao controla o som"; depois de um abafar que ele reprovou ("só abaixa o volume"), joystick para cima = vibrato (70 cents) + tremolo, para baixo = abre o filtro e soma agudos de uma cópia saturada (sintetizador.js, brilho). Testado com Ligar som e MIDI injetado, ao vivo: Pad e Sanfona respondem nos dois lados; agudos sobem em todos os timbres (de +0,6 dB no 303 a +9,9 dB nas Strings) e o volume varia de -2,5 a +7,5 dB. MPK conferida por SysEx: cima CC 1, baixo CC 2. Felipe confirmou na MPK ("agora sim ta legal", 2026-11-02). Pluck decai antes da medida, sem dado útil
- Faixas de centroide do AC-3 foram escritas sem definir a medida; medido (centroide por energia, janela em 0,6 s, C4 vel 100): Sanfona 871 Hz (Strings 839, Brass 791), Pífano 534 Hz (fundamental manda, como numa flauta), pico Sanfona −9 dB, Pífano −13 dB (1 dB abaixo da meta). Juízo final é a escuta
- Motor ganhou compensação de nível do ruído (o filtro tira 15–19 dB do ruído branco; nivel 1 ≈ oscilador em 1), fora do plano
- Bug fora do plano achado e corrigido: `guardar()` em estado.js validava com os padrões 8 timbres/2 kits e zerava timbre 9 e kit 2 ao salvar; agora recebe os totais (selftest cobre)
- Clássicos: caminhos de código só ganharam blocos guardados por `if (t.ruido)`/`if (t.envTom)`; medidos os 8 depois, sem linha de base antes
- Nome do demo do kit perdia o acento (kit-forr-.wav); corrigido para kit-forro.wav

### Bloqueios
Nenhum.

## Limites ativos

- Nada fora de Documentos/mpk-mini
- Sem timbre definitivo, sequenciador, samples, Electron ou dependência npm no 01-01

## Continuidade

Pausa: 2026-12-01, "salva e fecha o projeto". Árvore limpa; branches fase-5-estilos e fase-7-instrumento enviados ao GitHub
Arquivo de retomada atual: .paul/HANDOFF-2026-12-01.md

Última sessão de trabalho: 2026-11-02
Parou em: APPLY do 05-02 no checkpoint final; demos em demos/ (11 a 14 e kit-cumbia)
Depois disso: Fases 5 a 7 construídas, branch fase-7-instrumento; ele vai editar depois de pronto; v0.2 drum machine não começou
Próxima ação da escuta: Felipe toca os 4 timbres e o kit Cumbia e diz o que ajustar; com "aprovado", /paul:unify 05-02 e
  planejar o 05-03 (Samba); a escuta dos 8 clássicos e de Sanfona, Pífano e kit Forró continua pendente
Como abrir: node servir.mjs → http://localhost:9346 e "Ligar som" (o Chrome pergunta a permissão de MIDI no clique)
Arquivo de retomada: .paul/phases/07-instrumento/07-03-SUMMARY.md

---
*STATE.md — atualizado a cada ação significativa*
