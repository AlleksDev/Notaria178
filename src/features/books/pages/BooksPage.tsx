import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { usePermissions } from '../../../hooks/usePermissions';
import { apiErrorMessage } from '../../../utils/apiError';
import { searchArchive } from '../../search/api';
import type { SearchHit } from '../../search/types';
import { getBooks } from '../api';
import { BookFormModal } from '../components/BookFormModal';
import { FolioStrip } from '../components/FolioStrip';
import { PlaceModal } from '../components/PlaceModal';
import { bookName, folioRange, num, plural } from '../format';
import type { Book } from '../types';

const SHOWN = 3;

export const BooksPage = () => {
  const { isAdmin } = usePermissions();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [toSeat, setToSeat] = useState<SearchHit[]>([]);
  const [toSeatTotal, setToSeatTotal] = useState(0);
  const [showsAll, setShowsAll] = useState(false);
  const [error, setError] = useState('');
  const [isOpening, setIsOpening] = useState(false);
  const [seating, setSeating] = useState<SearchHit | null>(null);

  const load = useCallback(async () => {
    try {
      const [all, waiting] = await Promise.all([
        getBooks(),
        isAdmin ? searchArchive({ no_book: true, status: 'APPROVED', limit: 100 }) : null,
      ]);
      setBooks(all);
      setToSeat(waiting?.data ?? []);
      setToSeatTotal(waiting?.total ?? 0);
      setError('');
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudieron cargar los libros.'));
    }
  }, [isAdmin]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const open = books?.filter((b) => !b.closed_on) ?? [];
  // Como en el librero: del más antiguo al más reciente.
  const closed = books?.filter((b) => b.closed_on).reverse() ?? [];

  return (
    <div className="flex flex-col gap-8 w-full pb-8">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-600">Libros</h1>
        {isAdmin && !!books?.length && (
          <button onClick={() => setIsOpening(true)} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors">
            <Plus size={16} />
            Abrir libro
          </button>
        )}
      </div>

      {error && <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</p>}

      {!books && !error && <p className="py-20 text-center text-sm text-gray-400">Cargando libros…</p>}

      {books?.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-700">Todavía no hay libros</p>
          <p className="mt-1 text-sm text-gray-500">Abre el libro que la notaría está usando; los siguientes continúan su numeración.</p>
          {isAdmin && (
            <button onClick={() => setIsOpening(true)} className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors">
              <Plus size={16} />
              Abrir el primer libro
            </button>
          )}
        </div>
      )}

      {toSeat.length > 0 && !!books?.length && (
        <section aria-labelledby="to-seat" className="bg-white rounded-xl border border-gold px-6 py-5">
          <h2 id="to-seat" className="text-base font-bold text-gray-800">
            {toSeatTotal === 1 ? 'Una escritura aprobada espera su lugar' : `${num(toSeatTotal)} escrituras aprobadas esperan su lugar`}
          </h2>
          <ul className="mt-3 divide-y divide-gray-100">
            {(showsAll ? toSeat : toSeat.slice(0, SHOWN)).map((hit) => (
              <li key={hit.id} className="flex items-center gap-4 py-3">
                <Link to={`/works/${hit.id}`} className="flex-1 min-w-0 group">
                  <span className="block text-sm font-semibold text-gray-800 truncate group-hover:text-primary">{hit.client_name}</span>
                  <span className="block text-xs text-gray-500 truncate">
                    {[hit.folio && `Expediente ${hit.folio}`, hit.acts.join(', '), hit.book && `apartada en ${bookName(hit.book.book_kind, hit.book.book_number)}`].filter(Boolean).join(' · ')}
                  </span>
                </Link>
                <button onClick={() => setSeating(hit)} className="px-4 py-2 rounded-lg border border-primary text-primary text-sm font-semibold hover:bg-primary hover:text-white transition-colors">
                  Asentar
                </button>
              </li>
            ))}
          </ul>
          {toSeat.length > SHOWN && (
            <button onClick={() => setShowsAll(!showsAll)} className="mt-2 text-sm font-medium text-primary hover:underline">
              {showsAll ? 'Ver menos' : toSeatTotal > toSeat.length ? `Ver las ${num(toSeat.length)} más recientes` : `Ver las ${num(toSeatTotal)}`}
            </button>
          )}
        </section>
      )}

      {open.length > 0 && (
        <section aria-labelledby="open-books">
          <h2 id="open-books" className="mb-4 text-sm font-bold text-gray-500">En uso</h2>
          <div className="grid gap-5 lg:grid-cols-2">
            {open.map((book) => <OpenBook key={book.id} book={book} />)}
          </div>
        </section>
      )}

      {closed.length > 0 && (
        <section aria-labelledby="closed-books">
          <h2 id="closed-books" className="mb-4 text-sm font-bold text-gray-500">Cerrados</h2>
          <ul className="shelf">
            {closed.map((book) => (
              <li key={book.id}>
                <Link
                  to={`/libros/${book.id}`}
                  className={`spine ${book.kind === 'SPECIAL' ? 'spine-special' : ''}`}
                  aria-label={`${bookName(book.kind, book.number)}, folios ${folioRange(book.first_folio, book.last_folio)}, ${plural(book.seated, 'escritura', 'escrituras')}`}
                  title={book.first_deed && book.last_deed ? `Escrituras ${num(book.first_deed)} a ${num(book.last_deed)}` : undefined}
                >
                  <span className="spine-kind">{book.kind === 'SPECIAL' ? 'Especial' : 'Libro'}</span>
                  <span className="spine-number">{book.number}</span>
                  <span className="spine-folios">{folioRange(book.first_folio, book.last_folio)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isOpening && books && (
        <BookFormModal books={books} onClose={() => setIsOpening(false)} onSaved={() => { setIsOpening(false); load(); }} />
      )}
      {seating && <PlaceModal work={seating} onClose={() => setSeating(null)} onSaved={() => { setSeating(null); load(); }} />}
    </div>
  );
};

const OpenBook = ({ book }: { book: Book }) => {
  const total = book.last_folio - book.first_folio + 1;
  return (
    <Link to={`/libros/${book.id}`} className="group flex bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <span aria-hidden className={`cover ${book.kind === 'SPECIAL' ? 'cover-special' : ''}`}>
        <span className="text-[11px] tracking-wide">{book.kind === 'SPECIAL' ? 'Especial' : 'Libro'}</span>
        <span className="text-4xl font-bold leading-none">{book.number}</span>
      </span>
      <span className="flex-1 min-w-0 p-5">
        <span className="block text-lg font-bold text-gray-800 group-hover:text-primary">{bookName(book.kind, book.number)}</span>
        <span className="block mt-0.5 text-sm text-gray-500">
          {book.first_deed && book.last_deed
            ? `${plural(book.seated, 'escritura', 'escrituras')}, ${book.seated === 1 ? `la ${num(book.first_deed)}` : `de la ${num(book.first_deed)} a la ${num(book.last_deed)}`}`
            : 'Sin escrituras todavía'}
          {book.reserved > 0 && ` · ${plural(book.reserved, 'apartada', 'apartadas')}`}
        </span>
        <span className="block mt-5">
          <FolioStrip book={book} />
        </span>
        <span className="flex justify-between gap-3 mt-2 text-xs text-gray-500">
          <span>{plural(book.used_folios, 'folio usado', 'folios usados')}</span>
          <span>{plural(total - book.used_folios, 'libre', 'libres')}</span>
        </span>
      </span>
    </Link>
  );
};
