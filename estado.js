// Persistência do que o Felipe escolheu: timbre, kit, parâmetros dos timbres, ajustes das peças e dos kits.
// Puro: roda em Node (selftest) e no navegador (localStorage).

export const CHAVE = 'mpk.estado';
const PARAMETROS = ['corte', 'ressonancia', 'ataque', 'decaimento', 'sustain', 'release', 'modulacao', 'volume'];
const AJUSTES = { afinacao: [-24, 24, 0], decaimento: [0.1, 8, 1], tom: [0, 1, 0.5], nivel: [0, 2, 1] };

const num = (v, min, max, padrao) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : padrao);

function validarAjuste(a) {
  const r = {};
  for (const [k, [min, max, padrao]] of Object.entries(AJUSTES)) r[k] = num(a?.[k], min, max, padrao);
  return r;
}

/** Devolve um estado sempre válido a partir de qualquer coisa (lixo vira padrão). */
export function validarEstado(e, nTimbres = 8, nKits = 2, nPecas = 8) {
  const o = e && typeof e === 'object' ? e : {};
  const r = {
    versao: 1,
    timbre: Math.floor(num(o.timbre, 0, nTimbres - 1, 0)),
    kit: Math.floor(num(o.kit, 0, nKits - 1, 0)),
    parametros: [], ajustes: [], ajustesKit: [],
  };
  for (let i = 0; i < nTimbres; i++) {
    const p = Array.isArray(o.parametros) ? o.parametros[i] : null;
    r.parametros.push(p && typeof p === 'object' ? Object.fromEntries(PARAMETROS.map((k) => [k, num(p[k], 0, 1, NaN)]).filter(([, v]) => !Number.isNaN(v))) : {});
  }
  for (let k = 0; k < nKits; k++) {
    const aj = Array.isArray(o.ajustes) && Array.isArray(o.ajustes[k]) ? o.ajustes[k] : [];
    r.ajustes.push(Array.from({ length: nPecas }, (_, i) => validarAjuste(aj[i])));
    r.ajustesKit.push(validarAjuste(Array.isArray(o.ajustesKit) ? o.ajustesKit[k] : null));
  }
  return r;
}

export function guardar(armazem, estado, nTimbres = 8, nKits = 2) {
  try { armazem.setItem(CHAVE, JSON.stringify(validarEstado(estado, nTimbres, nKits))); return true; } catch { return false; }
}

/** null se não há nada guardado; senão um estado validado. */
export function carregar(armazem, nTimbres = 8, nKits = 2) {
  try {
    const s = armazem.getItem(CHAVE);
    if (!s) return null;
    return validarEstado(JSON.parse(s), nTimbres, nKits);
  } catch { return null; }
}

export function apagar(armazem) { try { armazem.removeItem(CHAVE); } catch { /* ignora */ } }
