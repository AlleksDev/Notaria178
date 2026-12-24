import type { BookEntry, Party } from '../books/types';
import type { WorkStatus } from '../works/types';

export type SearchWhere = 'all' | 'folio' | 'names' | 'text';

/** OWN: solo lo que ya puede ver. REQUESTED: pidió permiso. ALL: todo el archivo. */
export type SearchScope = 'OWN' | 'REQUESTED' | 'ALL';

export interface SearchExcerpt {
  document_id: string;
  document_name: string;
  /** 0 en los documentos de Word. */
  page: number;
  /** Lo encontrado va entre ⟦ y ⟧. */
  text: string;
}

export interface SearchHit {
  id: string;
  folio?: string;
  status: WorkStatus;
  created_at: string;
  client_name: string;
  branch_name: string;
  acts: string[];
  parties: Party[];
  book?: BookEntry;
  excerpts: SearchExcerpt[];
}

export interface SearchResult {
  total: number;
  data: SearchHit[];
  /** No hubo resultados exactos: son nombres parecidos. */
  similar: boolean;
  scope: SearchScope;
  /** Documentos que faltan por leer; -1 si el servidor no puede leerlos. */
  reading: number;
}

export interface SearchParams {
  q?: string;
  in?: SearchWhere;
  book_id?: string;
  no_book?: boolean;
  status?: WorkStatus;
  limit?: number;
  offset?: number;
}

export interface SearchPerson {
  id: string;
  full_name: string;
  role: string;
  branch_name?: string;
  scope: SearchScope;
}
