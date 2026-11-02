---
phase: 07-instrumento
plan: 03
completed: 2026-11-02
description: "O resto do instrumento: três osciladores, Chop nos pads, seis efeitos, arpejador, acordes, presets, texturas, histórico e link; planos 07-03, 07-04 e 07-05 feitos juntos"
type: Summary
about: "mpk-mini"
---

# Fase 7, Planos 03 a 05: o resto do instrumento

**Nenhum controle da tela fica apagado: osciladores, Chop, efeitos, arpejador, acordes, presets, texturas, histórico e link funcionam.**

Pedido de Felipe em 2026-11-02: "quero que vc faça tudo depois eu vou editando". Por isso os três planos foram feitos juntos, sem PLAN próprio nem checkpoint: o critério foi o escopo do ROADMAP e a maquete aprovada. A aprovação é a edição que ele fará depois.

## O que entrou

| Plano | Conteúdo | Arquivos |
|-------|----------|----------|
| 07-03 | 3 osciladores, 12 ondas, terrenos 3D desenhados da onda real, POSITION, PW, DETUNE, UNISON até 7, PITCH, FM B→A, GROUP, PITCH LINK, SINGLE/MULTI, envelope arrastável, mistura SAMPLE ↔ SYNTH | `ondas.js`, `sampler.js`, `tela-instrumento.js` |
| 07-04 | CHOP em 8 fatias pelos ataques, nos pads e na tela; VOZES, POLY/MONO, GLIDE, sensibilidade à velocidade, alcance do BEND; delay, reverb, chorus, comp, wide e flanger com BYPASS, ALL ON e ALL OFF | `efeitos.js`, `sampler.js`, `app.js` |
| 07-05 | ARP de 16 passos com divisão, 5 modos, oitavas, swing, latch e BPM; CHORD com 10 acordes; 8 presets de fábrica e os seus; EQ de 3 faixas; TAPE; STRETCH ×2 e ×4 sem mudar a altura | `ondas.js`, `efeitos.js`, `tela-instrumento.js` |
| Extras | TEXTURES (6 fundos gerados em código), HISTORY (até 30 estados, até recarregar), LINK (ajustes num link, sem o som), INST, ENV e CHOP como atalhos | `tela-instrumento.js` |

## Medido

Render offline, Chrome de teste, sem a MPK física e sem ouvido:

- Osciladores: C4 261,6 Hz; PITCH +12 e OCT +1 dão 523,3 Hz; DETUNE +100 dá 277,2 Hz. Onda, POSITION, UNISON, PW e FM mudam o render em −17 a −31 dB de diferença.
- 3 osciladores com UNISON 7, acorde de 8 notas em velocidade 127: pico −0,6 dB, sem passar de 0.
- Envelope: −35,9 dB em 50 ms, −15,1 dB em 300 ms, −23,9 dB no sustain, silêncio depois do release.
- Efeitos: todos mudam o render; COMP tira 2,2 dB; WIDE dá lados −180 dB em 0 e sobe de −30,2 para −24,1 dB em 2; BYPASS volta a ser idêntico ao seco.
- GLIDE: 130,8 → 242,5 → 523,3 Hz. BEND de 12 st dá 523,3 Hz. Velocidade 30 contra 127: 12,5 dB de diferença com sensibilidade 100%, nenhuma com 0%.
- STRETCH ×2 dobra a duração e fica a menos de 15 cents da altura original.
- O sampler mediu os mesmos números de antes da reescrita do motor.

Roteiro com mouse real por CDP: todas as abas, painéis e presets passaram; nenhum erro no console; estado inteiro volta ao recarregar. Selftest: 245 conferências, zero falhas.

## Decisões

| Decisão | Motivo |
|---------|--------|
| O vídeo não mostra o que INST, FX, ARP, MOD, LINK e TEXTURES fazem no LEADR | Comportamentos são decisão nossa, para ele editar |
| Aba OSC com mistura em zero mostra o botão "OUVIR OS OSCILADORES" | Senão os osciladores parecem mudos, o mesmo erro do "teclado não ligado" |
| Mistura padrão continua toda no sample | Abre tocando o som carregado, como ele aprovou |
| Knobs K1 a K8 mantêm o mapa aprovado em qualquer aba | Previsível nas mãos |

## Limites

- FM é só B→A e usa uma voz de modulação por nota.
- O Chop acha ataques claros; sem eles, faz 8 fatias iguais.
- HISTORY não sobrevive a recarregar a página.
- O LINK não leva o som, e presets seus guardam só o id do som local.
- Sons ainda não foram julgados por ouvido.

---
*Fase: 07-instrumento, Planos: 03 a 05. Concluído em 2026-11-02*
