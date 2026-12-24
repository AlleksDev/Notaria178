export type BookKind = 'ORDINARY' | 'SPECIAL';

/** Persona o empresa que comparece en la escritura. */
export interface Party {
  first_names: string;
  last_names?: string;
  role?: string;
}

/** Lugar de un expediente en un libro. Sin `deed_number` solo está apartado. */
export interface BookEntry {
  book_id: string;
  book_kind: BookKind;
  book_number: number;
  book_closed: boolean;
  deed_number?: number;
  first_folio?: number;
  last_folio?: number;
  deed_date?: string;
  did_not_pass: boolean;
}

export interface Book {
  id: string;
  kind: BookKind;
  number: number;
  first_folio: number;
  last_folio: number;
  opened_on: string;
  closed_on?: string;
  seated: number;
  reserved: number;
  used_folios: number;
  next_folio: number;
  first_deed?: number;
  last_deed?: number;
}

/** Renglón de un libro. `restricted`: solo se ven el número y los folios. */
export interface BookRow {
  work_id?: string;
  deed_number?: number;
  first_folio?: number;
  last_folio?: number;
  deed_date?: string;
  did_not_pass: boolean;
  restricted: boolean;
  work_folio?: string;
  work_status?: string;
  client_name?: string;
  acts?: string[];
  parties?: Party[];
}

export interface BookDetail extends Book {
  rows: BookRow[];
}

export interface NextPlace {
  deed_number: number;
  first_folio: number;
  last_folio: number;
  free_folios: number;
  /** Páginas de la escritura; 0 si no se conocen. */
  pages: number;
}

export interface BookForm {
  kind: BookKind;
  number: number;
  first_folio: number;
  last_folio: number;
  opened_on: string;
}

export interface PlaceForm {
  book_id: string;
  deed_number?: number;
  first_folio?: number;
  last_folio?: number;
  deed_date?: string;
  did_not_pass?: boolean;
}
