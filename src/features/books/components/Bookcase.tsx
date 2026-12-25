import { Link } from 'react-router-dom';
import { bookName, folioRange, num, plural } from '../format';
import type { Book } from '../types';

export const PER_SHELF = 5;

/** Librero de los libros cerrados: cinco por estante, del más antiguo al más reciente. */
export const Bookcase = ({ books }: { books: Book[] }) => {
  const shelves = Array.from({ length: Math.ceil(books.length / PER_SHELF) }, (_, i) => books.slice(i * PER_SHELF, (i + 1) * PER_SHELF));

  return (
    <div className="bookcase">
      <div className="shelves">
        {shelves.map((shelf) => (
          <ul key={shelf[0].id} className="shelf">
            {shelf.map((book) => (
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
        ))}
      </div>
    </div>
  );
};
