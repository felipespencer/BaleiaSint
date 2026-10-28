---
phase: 04-acabamento
plan: 01
status: complete
completed: 2026-10-28
type: Summary
about: "mpk-mini"
---

# 04-01 — Persistência, estresse, LEIA-ME

## O que foi feito

- `estado.js`: guardar/carregar/apagar com validação (lixo vira padrão); `app.js` salva com debounce de 500 ms a
  cada troca de timbre, kit ou knob e aplica o guardado ao ligar o som; "zerar" no rodapé (dois cliques em 3 s).
- `bateria.js`: `todosAjustes`/`todosAjustesKit` para a persistência; vozes longas param em 2× o decaimento
  (pratos terminavam só em 3×, e o crash do 909 segurava a voz por 11 s).
- `LEIA-ME.md` reescrito: abrir, tabela dos 8 timbres e dos 2 kits, knobs nos dois focos, troca pela MPK,
  aprender, pânico, zerar, demos e testes, arquivos, passo de publicar no GitHub (do Felipe).
- Selftest: 82 conferências.

## Conferido (Chrome, injeção)

- Persistência: timbre 3, kit 909, corte do timbre 3 = 0.157, afinação da caixa 909 = 6.9, volume do kit 909 =
  0.756 → recarregar + "Ligar som" → tudo igual, faixas marcando Piano elétrico e 909.
- Estresse: 200 notas + 200 batidas em 10,5 s com troca de timbre a cada 10, de kit a cada 25, knobs e pitch bend
  → 0 vozes do sintetizador, 0 teclas acesas, bateria zera depois do crash (3,3 s), nível 0, console limpo.

## Pendências para o Felipe

- Ouvir os 8 timbres e os 2 kits (demos enviados) e pedir ajustes de gosto.
- Testar na MPK real: PROG CHANGE + pad para trocar timbre, CC + pad para trocar kit, knobs com foco.
- Publicar no GitHub (comando no LEIA-ME).
