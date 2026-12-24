import type { BookKind, Party } from './types';

export const num = (n: number) => n.toLocaleString('es-MX');

export const bookName = (kind: BookKind, number: number) =>
  kind === 'SPECIAL' ? `Libro especial ${number}` : `Libro ${number}`;

export const folioRange = (first: number, last: number) =>
  first === last ? num(first) : `${num(first)} – ${num(last)}`;

/** "folio 12" o "folios 12 – 15" */
export const folios = (first: number, last: number) =>
  `${first === last ? 'folio' : 'folios'} ${folioRange(first, last)}`;

export const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;

export const partyName = (p: Party) => [p.first_names, p.last_names].filter(Boolean).join(' ');

/** Como va en el índice: por apellidos. */
export const indexName = (p: Party) => (p.last_names ? `${p.last_names}, ${p.first_names}` : p.first_names);

/** Minúsculas y sin acentos, para comparar. */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const longDay: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
export const shortDay: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
