# MPK mini

Instrumento para a Akai MPK mini 3: uma página no Chrome que recebe a controladora por Web MIDI e toca por Web Audio.
Sem instalar nada além do Node.

## Abrir

1. Ligue a MPK mini 3 no USB.
2. Na pasta do projeto: `node servir.mjs`
3. No Chrome: http://localhost:9346 e **permita o MIDI** quando ele perguntar.
4. Clique em **Ligar som** (o navegador só toca depois de um clique).

A tela espelha cada controle: teclas, pads (com o banco), knobs, joystick e os botões locais da MPK, que não mandam
MIDI mas têm o estado deduzido pelo que chega (oitava, banco, full level, CC/prog change, arpejador, note repeat).

## Se o programa da MPK mudar

O mapa padrão é o programa **MinorPads** medido em 2026-10-27 (`mapa.js`). Para refazer um controle: clique em
**aprender**, depois no pad, knob, X ou Y na tela, e mexa nele na MPK. O mapa fica guardado no navegador;
**exportar** baixa `mapa.json` e **restaurar** volta ao medido.

## Testar sem a controladora

```
node tools/selftest.mjs
```

No navegador, `window.mpk.injetar([0x90, 60, 100])` alimenta o mesmo caminho da porta real.

## Estado

Fase 1 do plano: controladora na tela com som provisório. Os timbres clássicos (sintetizadores nas teclas,
808 e 909 nos pads) vêm nas fases seguintes; a drum machine é o marco seguinte.
