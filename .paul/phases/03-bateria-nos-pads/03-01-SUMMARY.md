---
phase: 03-bateria-nos-pads
plan: 01
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 03-01 — Kit 808 nos pads

## O que foi feito

- `kits.js`: receita do kit 808 (8 peças com tipo de síntese e números), `validarKit()`, frequências das seis
  quadradas do metal do 808.
- `bateria.js`: motor de percussão com síntese por tipo (bumbo com queda de altura e clique, caixa de dois tons +
  ruído, palmas em 3 rajadas + cauda, chimbal/prato de seis quadradas em bandpass + highpass, tom, cowbell de duas
  quadradas), choke por grupo, velocidade na amplitude e no clique, compensação de nível por tipo, saturação
  compartilhada para bumbo e tom, ajustes por peça (afinação, decaimento, tom, nível) prontos para o 03-02.
- `som.js`: pads → bateria (estalo provisório removido); compressor virou limitador (limiar −4 dB, razão 10) e um
  limitador suave por WaveShaper (identidade até 0.7, nunca passa de ±1) entrou na saída.
- `app.js`: faixa "Kit dos pads" (808 na posição 1), CC 20–27 no canal 10 (pads em modo CC) escolhe o kit, pads
  mostram o nome da peça, `mpk.gravarDemoKit(i)`, `mpk.renderizar(segundos, programa)` para medir fora do ar.
- Selftest: 72 conferências.

## Medições (OfflineAudioContext, velocidade 110)

| Peça | Pico RMS 10 ms | Duração (>10 % do pico) | Centroide |
|---|---|---|---|
| Bumbo | 0.335 | 480 ms | 216 Hz |
| Caixa | 0.129 | 160 ms | 5,3 kHz |
| Palmas | 0.151 | 170 ms (3 picos nos primeiros 40 ms) | 4,8 kHz |
| Chimbal F | 0.074 | 70 ms (RMS a 150 ms = 0,1 % do pico) | 9,5 kHz |
| Chimbal A | 0.159 | 460 ms | 9,5 kHz |
| Tom | 0.263 | 260 ms | 223 Hz |
| Cowbell | 0.146 | 240 ms (99,5 % da energia entre 500 e 900 Hz) | 993 Hz |
| Prato | 0.209 | 1,0 s | 12,3 kHz |

- Choke: chimbal aberto some 100 ms depois do fechado (RMS 0 contra 0.0013 esperado sem choke).
- Velocidade: bumbo a 127 tem pico 4,6× o de 40.
- Tudo junto (bumbo + prato + caixa + palmas a 127): pico de amostra 0.83, sem estouro.
- Demo `kit-808.wav`: 10 s, pico 1.02 (limitado; antes do limitador era 1.9).

## Decisões

- Níveis por tipo compensados dentro do motor (chimbal ×30, caixa ×14…) porque os filtros derrubam muito o metal e o
  ruído; a receita guarda o `nivel` musical.
- O compressor do Web Audio tem ganho automático de compensação que estourava a mistura; passou a limitador e
  ganhou um clipe suave atrás.

## Pendências

- Felipe ouvir o kit; a caixa pode pedir mais corpo (tons) e o chimbal mais brilho, a gosto.
- Kit 909, knobs da bateria e FULL LEVEL/NOTE REPEAT conferidos no 03-02.
