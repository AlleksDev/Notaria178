import { folioRange, num } from '../books/format';

interface Details {
  book?: number;
  kind?: string;
  folio?: string;
  deed_number?: number;
  first_folio?: number;
  last_folio?: number;
  document_name?: string;
  query?: string;
  name?: string;
  allowed?: boolean;
}

interface Phrase {
  action: string;
  target: string;
}

/** Lo que dice el historial de los libros y del buscador. */
export const describeBookAction = (action: string, details: Details = {}): Phrase | null => {
  const book = details.book ? `${details.kind === 'SPECIAL' ? 'libro especial' : 'libro'} ${details.book}` : 'libro';
  const file = details.folio ? `expediente ${details.folio}` : 'expediente sin número';
  const deed = details.deed_number ? `la escritura ${num(details.deed_number)}` : 'una escritura';
  const folios = details.first_folio && details.last_folio ? ` (folios ${folioRange(details.first_folio, details.last_folio)})` : '';

  switch (action) {
    case 'OPEN_BOOK':
      return { action: `abrió el ${book}`, target: '' };
    case 'UPDATE_BOOK':
      return { action: `corrigió los datos del ${book}`, target: '' };
    case 'CLOSE_BOOK':
      return { action: `cerró el ${book}`, target: '' };
    case 'REOPEN_BOOK':
      return { action: `volvió a abrir el ${book}`, target: '' };
    case 'DELETE_BOOK':
      return { action: `borró el ${book}, que estaba vacío`, target: '' };
    case 'RESERVE_IN_BOOK':
      return { action: `apartó lugar en el ${book} para el`, target: file };
    case 'SEAT_IN_BOOK':
      return { action: `asentó ${deed} en el ${book}${folios}, del`, target: file };
    case 'REMOVE_FROM_BOOK':
      return { action: `quitó ${deed} del ${book}${folios}, del`, target: file };
    case 'UPDATE_PARTIES':
      return { action: 'cambió los comparecientes del', target: file };
    case 'CONSULT':
      return { action: 'consultó con permiso el', target: file };
    case 'CONSULT_FILE':
      return { action: `consultó con permiso el archivo "${details.document_name ?? ''}" del`, target: file };
    case 'SEARCH':
      return { action: `buscó "${details.query ?? ''}" en todo el archivo`, target: '' };
    case 'REQUEST_SEARCH':
      return { action: 'pidió permiso para buscar en todo el archivo', target: '' };
    case 'SEARCH_ACCESS':
      return { action: details.allowed ? 'autorizó a buscar en todo el archivo a' : 'quitó el permiso de buscar en todo el archivo a', target: details.name ?? '' };
  }
  return null;
};
