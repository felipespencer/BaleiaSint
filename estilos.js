// Estilos prontos: um clique põe o timbre nas teclas, o kit nos pads e mostra o BPM típico. Puro.
export const ESTILOS = [
  { familia: 'Forró', nome: 'Pé-de-serra', timbre: 'Sanfona', kit: 'Forró', bpm: 110 },
  { familia: 'Forró', nome: 'De pífano', timbre: 'Pífano', kit: 'Forró', bpm: 95 },
  { familia: 'Forró', nome: 'Eletrônico', timbre: 'Órgão', kit: '808', bpm: 130 },
  { familia: 'Cumbia', nome: 'Colombiana', timbre: 'Gaita colombiana', kit: 'Cumbia', bpm: 90 },
  { familia: 'Cumbia', nome: 'Vallenata', timbre: 'Acordeón vallenato', kit: 'Cumbia', bpm: 105 },
  { familia: 'Cumbia', nome: 'Chicha', timbre: 'Guitarra chicha', kit: 'Cumbia', bpm: 100 },
  { familia: 'Cumbia', nome: 'Sonidera', timbre: 'Órgão sonidero', kit: 'Cumbia', bpm: 85 },
  { familia: 'Samba', nome: 'De roda', timbre: 'Cavaquinho', kit: 'Samba', bpm: 100 },
  { familia: 'Samba', nome: 'Partido-alto', timbre: 'Violão de 7', kit: 'Samba', bpm: 95 },
  { familia: 'Samba', nome: 'Bossa', timbre: 'Violão de 7', kit: 'Samba', bpm: 130 },
  { familia: 'Games', nome: 'Aventura', timbre: 'Harpa de fada', kit: '808', bpm: 90 },
  { familia: 'Games', nome: 'Chefão', timbre: 'Baixo Mega Drive', kit: '909', bpm: 150 },
];

/** O estilo com os índices resolvidos; null se o timbre ou o kit não existe. */
export function resolverEstilo(e, timbres, kits) {
  const timbre = timbres.findIndex((t) => t.nome === e.timbre), kit = kits.findIndex((k) => k.nome === e.kit);
  return timbre < 0 || kit < 0 ? null : { ...e, indiceTimbre: timbre, indiceKit: kit };
}
