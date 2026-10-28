// Web MIDI: acha a MPK mini, entrega mensagens decodificadas, avisa quando liga ou desliga.
import { decodificar } from './mensagens.js';

/**
 * @param {object} o
 * @param {(m: object, origem: string) => void} o.aoMensagem  mensagem decodificada ('porta' ou 'injetado')
 * @param {(estado: object) => void} o.aoEstado               {conectada, nome, entradas, saidas, erro}
 */
export function criarMidi({ aoMensagem, aoEstado }) {
  let acesso = null;
  let entrada = null;

  function nomes(lista) { return [...lista.values()].map((p) => p.name); }

  function escolher() {
    const entradas = [...acesso.inputs.values()];
    const preferida = entradas.find((p) => /mpk mini/i.test(p.name)) || entradas[0] || null;
    if (entrada && entrada !== preferida) entrada.onmidimessage = null;
    entrada = preferida;
    if (entrada) {
      entrada.onmidimessage = (e) => {
        const m = decodificar(e.data, e.timeStamp);
        if (m) aoMensagem(m, 'porta');
      };
    }
    aoEstado({
      conectada: !!entrada && entrada.state === 'connected',
      nome: entrada ? entrada.name : null,
      entradas: nomes(acesso.inputs), saidas: nomes(acesso.outputs), erro: null,
    });
  }

  async function iniciar() {
    if (!navigator.requestMIDIAccess) { aoEstado({ conectada: false, nome: null, entradas: [], saidas: [], erro: 'este navegador não tem Web MIDI' }); return false; }
    try {
      acesso = await navigator.requestMIDIAccess({ sysex: false });
    } catch (e) {
      aoEstado({ conectada: false, nome: null, entradas: [], saidas: [], erro: 'permissão de MIDI negada: ' + e.message });
      return false;
    }
    acesso.onstatechange = () => escolher();
    escolher();
    return true;
  }

  /** Alimenta o mesmo caminho da porta real com bytes crus (teste sem a controladora). */
  function injetar(bytes, t = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
    const m = decodificar(bytes, t);
    if (m) aoMensagem(m, 'injetado');
    return m;
  }

  return { iniciar, injetar, get entrada() { return entrada; } };
}
