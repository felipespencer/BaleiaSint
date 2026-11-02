---
description: "Felipe liga a MPK mini 3 no PC, abre uma página e toca timbres clássicos de sintetizador nas teclas e de bateria nos pads, com todos os controles da controladora em uso"
type: Project
about: "mpk-mini"
---

# MPK mini: instrumento de timbres clássicos

## O que é

Um instrumento para a Akai MPK mini 3 do Felipe: uma página no Chrome que recebe a controladora por Web MIDI e toca
por Web Audio. Simples de abrir e de usar, mas completo: cada tecla, pad, knob e o joystick fazem alguma coisa, e os
sons são os clássicos (sintetizadores analógicos nas teclas, TR-808 e TR-909 nos pads). Primeiro é só para tocar;
a drum machine (sequenciador de passos) vem no marco seguinte.

## Valor central

Felipe liga a MPK mini 3, abre a página e toca na hora, com timbres clássicos, usando todos os controles da
controladora, sem instalar DAW nem plugin.

## Estado atual

| Atributo | Valor |
|----------|-------|
| Tipo | Aplicação (web, Chrome no Windows) |
| Versão | 0.0.0 |
| Status | Planejando a Fase 1 |
| Última atualização | 2026-10-27 |

## A controladora (medido em 2026-10-27, programa atual da MPK mini 3)

| Controle | O que manda | Observação |
|----------|-------------|------------|
| 25 teclas | Note On/Off, canal 1, notas 48–72 (C3–C5), com velocidade | oct −/+ desloca em 12 (não medido ainda) |
| 8 pads, banco A | Note On/Off, canal 10, notas 45 47 48 50 52 53 55 57 (pad 1 a 8), com velocidade | escala de lá menor; não é o padrão "MPC" (36–43) |
| 8 pads, banco B | a medir no primeiro teste | provavelmente 8 notas no canal 10 |
| 8 knobs K1–K8 | CC 70–77, canal 1, valor absoluto 0–127 | |
| Joystick X | Pitch bend, canal 1, −8192 a +8191, volta ao 0 | |
| Joystick Y | CC 1 (modulação), 0–127, volta ao 0 | |
| 10 botões locais: ARP ON/OFF, TAP TEMPO, OCT −, OCT +, FULL LEVEL, NOTE REPEAT, BANK A/B, CC, PROG CHANGE, PROG SELECT | não mandam MIDI; mudam o que teclas e pads enviam | o app deduz o estado pelo fluxo (oitava, banco, velocidade 127, CC/PC, ritmo do ARP); PROG SELECT não tem leitura |
| Visor OLED | mostra "PGM: MinorPads" e "BPM: 120" | o programa atual se chama MinorPads; o app espelha o visor |
| Rótulos impressos | arpejador: K1 DIVISION, K2 SWING, K3 MODE, K4 OCT, K5 LATCH, K6 SYNC, K7 +/−; teclas 1/4 … SWING 64% | ficam desenhados na tela, como na MPK |

Porta MIDI: "MPK mini 3" (entrada e saída). A saída não foi usada ainda (a mk3 não tem LED RGB endereçável pelo PC).
Foto de referência: `foto-mpk.jpg`; maquete aprovada: `maquete.html`.

## Requisitos

### Funções centrais

- Detectar a MPK mini 3 sozinha, inclusive ligada depois da página aberta
- Espelhar na tela cada controle físico: teclas, pads (com banco), knobs, joystick, e os 10 botões locais com o
  estado deduzido, mais o visor
- Teclas tocam timbres clássicos de sintetizador, polifônicos, com velocidade, pitch bend e modulação
- Pads tocam bateria clássica (808 e 909), com velocidade
- Knobs mexem nos parâmetros do timbre em foco (filtro, envelope, volume; afinação e decaimento da bateria)
- Trocar de timbre e de kit sem tirar a mão da controladora
- Modo "aprender": se o programa da MPK mudar, clicar no controle na tela e mexer nele refaz o mapa

### Validado (entregue)
Nada ainda.

### Em andamento
Nada ainda.

### Planejado (próximo)
- v0.1 Tocar: controladora na tela, timbres de teclado, bateria nos pads, acabamento
- v0.2 Drum machine: sequenciador de passos nos pads, tempo, gravação

### Fora do escopo (por enquanto)
- Sequenciador e gravação (v0.2)
- Versão instalável (Electron) e celular
- Outras controladoras

## Restrições

### Técnicas
- Chrome no Windows: Web MIDI e Web Audio; o som só começa depois de um clique (política do navegador)
- HTML + JS puro, sem build e sem dependência npm; só o Node para servir a página em localhost
- Latência: AudioContext com latencyHint "interactive"; medir e mostrar na tela
- Os sons são sintetizados em Web Audio (código próprio). io-808 e Driftbox (MIT) servem de referência das receitas, não de dependência. Os sons que o Felipe importa no instrumento são a exceção (decisão de 2026-11-02); o programa não traz sample de terceiros, e os sons de partida são os timbres de games renderizados no primeiro uso

### De negócio
- Software livre, interface em português, como os outros projetos do Felipe

## Decisões

| Decisão | Motivo | Data | Status |
|---------|--------|------|--------|
| Página web em Chrome, sem Electron | Web MIDI e Web Audio bastam; é o mais simples de abrir | 2026-10-27 | Ativa |
| Mapa medido na controladora real, com modo "aprender" | O programa da MPK do Felipe não é o de fábrica | 2026-10-27 | Ativa |
| Timbres sintetizados, não samples | Sem licença de terceiros; knobs mexem de verdade no som | 2026-10-27 | Ativa, a confirmar no ouvido |
| Instrumento com sampler de sons importados | Pedido do Felipe a partir do plugin LEADR: funções e clima iguais, nome e arte próprios. Timbres e kits seguem sintetizados; os sons importados ficam só no navegador dele | 2026-11-02 | Ativa |
| Pads = bateria, teclas = sintetizador | É o uso natural da MPK e o caminho para a drum machine | 2026-10-27 | Ativa |

## Métricas de sucesso

| Métrica | Alvo | Atual | Status |
|---------|------|-------|--------|
| Do "ligar" ao primeiro som | menos de 10 s | - | Não começou |
| Controles físicos refletidos na tela | 100 % (25 + 16 + 8 + 2) | - | Não começou |
| Timbres de teclado e kits de bateria | 8 timbres, 2 kits | - | Não começou |
| Latência tecla → som | menos de 20 ms no Chrome | - | Não começou |

## Tecnologia

| Camada | Tecnologia | Observação |
|--------|------------|------------|
| Entrada | Web MIDI API | porta "MPK mini 3" |
| Som | Web Audio API | síntese própria |
| Tela | HTML + CSS + JS puro | sem framework |
| Servir | node servir.mjs | localhost, porta fixa 9346 |

## Links

| Recurso | URL |
|---------|-----|
| Repositório | a criar no GitHub (felipespencer) |
| Protocolo da mk3 | manual da Akai; mapa real medido em mapa.js |

---
*Criado: 2026-10-27*
