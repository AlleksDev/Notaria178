import { folioRange, num } from '../format';
import type { Book, BookRow } from '../types';

interface FolioStripProps {
  book: Book;
  /** Con las escrituras se dibuja cada una en su lugar; sin ellas, solo cuánto se ha usado. */
  rows?: BookRow[];
}

/** El libro visto de canto: cada franja es una escritura y lo claro son los folios libres. */
export const FolioStrip = ({ book, rows }: FolioStripProps) => {
  const total = book.last_folio - book.first_folio + 1;
  const percent = (n: number) => `${(n / total) * 100}%`;

  return (
    <span className="relative block h-3 rounded-sm bg-gray-200 overflow-hidden" aria-hidden>
      {rows ? (
        rows.map((row, i) =>
          row.first_folio && row.last_folio ? (
            <span
              key={i}
              title={`Escritura ${num(row.deed_number ?? 0)}: ${folioRange(row.first_folio, row.last_folio)}`}
              className={`absolute inset-y-0 border-r border-white/70 ${row.did_not_pass ? 'bg-gray-400' : 'bg-primary'}`}
              style={{ left: percent(row.first_folio - book.first_folio), width: percent(row.last_folio - row.first_folio + 1) }}
            />
          ) : null
        )
      ) : (
        <span className="absolute inset-y-0 left-0 bg-primary" style={{ width: percent(book.used_folios) }} />
      )}
    </span>
  );
};
