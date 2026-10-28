// Decodifica bytes MIDI em mensagens. Puro: roda em Node e no navegador.

export const TIPOS = { 8: 'noteOff', 9: 'noteOn', 10: 'polyAT', 11: 'cc', 12: 'program', 13: 'chanAT', 14: 'pitchBend' };

/**
 * @param {ArrayLike<number>} bytes  mensagem completa (Web MIDI entrega uma por evento)
 * @param {number} t                 carimbo de tempo em ms
 * @returns {object|null}            {tipo, canal 1–16, d1, d2, bend?, t} ou null se não for mensagem de canal
 */
export function decodificar(bytes, t = 0) {
  const status = bytes[0];
  if (status === undefined || status < 0x80) return null;
  if (status >= 0xF0) return { tipo: 'sistema', status, t };
  const tipo = TIPOS[status >> 4];
  const m = { tipo, canal: (status & 15) + 1, d1: bytes[1] ?? 0, d2: bytes[2] ?? 0, t };
  if (tipo === 'noteOn' && m.d2 === 0) m.tipo = 'noteOff';     // convenção: Note On com velocidade 0 é Note Off
  if (tipo === 'pitchBend') m.bend = ((m.d2 << 7) | m.d1) - 8192;
  return m;
}

const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Nome da nota na convenção da Akai (C3 = 48, como impresso na MPK). */
export function nomeDaNota(n) {
  return NOMES[n % 12] + (Math.floor(n / 12) - 1);
}

/** Texto curto de uma mensagem, para a linha "último evento". */
export function descrever(m) {
  if (!m) return '';
  switch (m.tipo) {
    case 'noteOn': case 'noteOff': return `${m.tipo} ch${m.canal} nota ${m.d1} vel ${m.d2}`;
    case 'cc': return `cc ${m.d1} = ${m.d2} ch${m.canal}`;
    case 'pitchBend': return `pitchBend ${m.bend > 0 ? '+' : ''}${m.bend} ch${m.canal}`;
    case 'program': return `program ${m.d1} ch${m.canal}`;
    default: return `${m.tipo} ch${m.canal ?? '-'} ${m.d1 ?? ''} ${m.d2 ?? ''}`.trim();
  }
}
