---
phase: 02-timbres-nas-teclas
plan: 01
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 02-01 — Motor de síntese e 4 timbres nas teclas

## O que foi feito

- `timbres.js`: receitas declarativas (osciladores, aditivo, FM, filtro, envelopes, LFO, chorus, saturação, tremolo,
  velocidade, mono/glide), escalas 0..1 ↔ real dos 8 parâmetros, `validar()` e `parametrosIniciais()`.
  Receitas: Baixo Moog (mono, glide), Pad Juno, Piano elétrico (FM 2 op + tine), Órgão (onda periódica + percussão).
- `sintetizador.js`: motor polifônico de 8 vozes com roubo, barramento por timbre (saturação tanh → chorus de duas
  linhas → tremolo → ganho), envelopes por automação, vibrato por LFO compartilhado, pitch bend, mono com pilha de
  notas e glide, `definirParametro` (corte/ressonância/volume agem nas vozes vivas). Aceita tempo explícito em
  `tocar`/`soltar` para o OfflineAudioContext.
- `som.js`: `criarMotor(ctx)` monta mestre + compressor + analisador + sintetizador + estalo dos pads; `criarSom()`
  embrulha o contexto ao vivo e expõe nível, centroide espectral e latência.
- `app.js`: faixa de timbres (8 posições, 4 preenchidas), rótulo de parâmetro em cada knob (CUTOFF, RESSON, ATAQUE,
  DECAIM, SUSTAIN, RELEASE, MOD, VOLUME), knob sem girar mostra o valor guardado do timbre em cinza, Program
  Change n → timbre n, visor com o timbre, `mpk.gravarDemo(s)` (OfflineAudioContext → WAV 16 bits → POST).
- `servir.mjs`: `POST /gravar?nome=x.wav` grava em `demos/`.
- Selftest: 62 conferências (validação das receitas, escalas, mono).

## Medições (Chrome, injeção, analisador)

| Timbre | RMS 50 ms | RMS 150 ms | RMS 2 s (presa) | Centroide | Depois do release |
|---|---|---|---|---|---|
| Baixo Moog (C1) | 0.349 | 0.338 | 0.336 | 633 Hz | 0 |
| Pad Juno (acorde) | 0.010 | 0.027 | 0.081 | 631 Hz | 0.0035 após 1,6 s (release 1,5 s) |
| Piano elétrico | 0.380 | 0.384 | 0.145 | 844 Hz | 0 |
| Órgão | 0.237 | 0.176 | 0.231 | 924 Hz | 0 |

- Pitch bend: detune dos osciladores vai a +200 cents com o joystick no máximo (conferido direto nos nós).
- Knob 1 em Pad Juno: parâmetro corte 0.52 → 0.079; rótulo CUTOFF; knobs não girados em cinza.
- Program Change 1 → timbre 2 ativo na faixa e no visor.
- Vozes presas antes de trocar de timbre terminam ao soltar a tecla (bug achado e corrigido).
- Demos: 4 WAV de 441 044 bytes (44,1 kHz, mono, 16 bits), picos 0.29–0.58, enviados ao Felipe.

## Decisões

- O knob físico é absoluto: ao trocar de timbre a tela mostra o valor guardado em cinza e só aplica o físico
  quando ele gira (sem pulo).
- Piano elétrico: sustain 0.2 e decaimento 1.5 s para a nota presa decair como um EP de verdade.

## Desvios

- Nenhum de escopo. Dois bugs corrigidos no apply: `soltar` ignorava vozes de outro timbre no modo mono;
  `Math.max(...buffer)` estourava a pilha no cálculo do pico do demo.

## Pendências

- Felipe ouvir os 4 demos e dizer o que ajustar (ele estava fora; autorizou seguir).
- Centroide espectral é pouco sensível ao bend (tremolo e resolução da FFT); conferência do bend fica pelo detune.
