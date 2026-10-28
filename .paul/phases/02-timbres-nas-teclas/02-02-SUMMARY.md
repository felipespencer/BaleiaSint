---
phase: 02-timbres-nas-teclas
plan: 02
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 02-02 — Mais 4 timbres, soltar tudo, demos de todos

## O que foi feito

- `timbres.js`: Lead 303 (mono, glide 80 ms, filtro Q 12 com envelope de 3000 Hz, saturação 0.4), Strings (3 serras,
  chorus 0.8, ataque 350 ms), Brass (filtro abrindo 500 → 4000 Hz em 90 ms), Pluck (filtro e amplitude decaindo,
  sem sustain). Faixa com 8 timbres, sem "em breve".
- `app.js`: frases de demo dos 4; `soltarTudo()` no duplo clique em "som ligado" e quando a MPK desconecta;
  `mpk.soltarTudo` exposto.
- Selftest: 68 conferências.

## Medições (Chrome, injeção)

| Timbre | Medida | Resultado |
|---|---|---|
| Lead 303 | 2 teclas presas | 1 voz; glide 110 → 220 Hz passando por 175 Hz; solta a 2ª e volta a 110 Hz |
| Strings | RMS 50 ms / 1 s / 2 s | 0.005 / 0.055 / 0.050 (ataque lento, sustenta) |
| Brass | centroide 30 ms → 150 ms | 479 Hz → 1597 Hz (filtro abre) |
| Pluck | RMS pico → 1 s | 0.054 → 0.0003 (decai sozinho); ganho subiu de 0.6 para 0.9 por estar baixo |
| Soltar tudo | 3 notas presas + duplo clique real | 0 vozes, 0 teclas acesas, aviso "notas soltas" |

- Demos: 8 WAV (441 044 bytes cada), picos 0.21–0.58, os 4 novos enviados ao Felipe.

## Pendências

- Escuta do Felipe nos 8 demos; ajustes de gosto ficam para depois do retorno.
- Strings e Pad Juno são os mais baixos (pico 0.21 e 0.29): subir o ganho se ele achar fraco.
