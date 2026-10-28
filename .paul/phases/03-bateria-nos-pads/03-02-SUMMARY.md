---
phase: 03-bateria-nos-pads
plan: 02
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 03-02 — Kit 909, foco dos knobs, demo

## O que foi feito

- `kits.js`: kit 909 (bumbo curto com clique highpass 2 kHz e saturação forte, caixa com 75 % de ruído, palmas de 4
  rajadas, chimbais com ruído misturado, tom, ride com "ping" de 1,8 kHz, crash) e `METAL_909`.
- `bateria.js`: tipos ride e crash, clique por highpass, ruído nos chimbais quando a receita pede, ajustes por kit
  (`ajustarKit`) somados aos da peça; ruído em loop (o buffer de 1 s cortava os pratos).
- `app.js`: foco dos knobs (tecla → sintetizador, pad → bateria com a última peça), K1–K4 na peça (afinação ±12
  semitons, decaimento ×0.25–×4, tom, nível) e K5–K8 no kit, rótulos que trocam com o foco, valores guardados em
  cinza, visor com "knobs: bateria · Bumbo".
- Selftest: 75 conferências.

## Medições (OfflineAudioContext, velocidade 110)

| Peça 909 | Duração | Outros |
|---|---|---|
| Bumbo | 290 ms | clique com centroide 18,9 kHz nos primeiros 6 ms; pico 0.235 |
| Caixa | 210 ms | centroide 5,4 kHz |
| Chimbal F / A | 90 ms / 340 ms | centroide 12,1 kHz |
| Ride | 1,1 s | centroide 11,7 kHz |
| Crash | 2,2 s | |
| Palmas / Tom | 220 ms / 280 ms | |

- Prato 808 depois do loop do ruído: 1,4 s (era 1,0 s).
- Ajustes: decaimento ×4 no bumbo 909 → duração 290 ms → 1,0 s; nível 0 → pico 0.0001; afinação do kit +12 →
  centroide do bumbo 94 → 162 Hz.
- Foco ao vivo: pad → rótulo K1 "AFINAÇÃO", knob mostra 64 em cinza, CC 70 = 127 → afinação da peça 12; K8 = 0 →
  volume do kit 0; tecla → rótulo "CUTOFF", CC 70 mexe no corte do sintetizador e a afinação da peça fica 12.
- Demos: `kit-909.wav` (pico 1.02) e `kit-808.wav` regravado (1.02), enviados ao Felipe.

## Decisões

- Ajuste do kit soma com o da peça (afinação em semitons, decaimento e nível multiplicam, tom desloca).
- Ruído em loop em todas as peças: sem fim brusco em sons longos.

## Pendências

- Escuta do Felipe nos dois kits.
- FULL LEVEL e NOTE REPEAT da MPK: já deduzidos na tela desde a Fase 1; o som segue a velocidade que chega, logo
  FULL LEVEL soa no máximo. Sem teste físico nesta sessão.
