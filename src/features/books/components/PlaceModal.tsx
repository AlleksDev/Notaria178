import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, ModalButtons, ErrorNote } from '../../../components/Modal';
import { fieldInput, fieldLabel } from '../../../components/fieldStyles';
import { usePermissions } from '../../../hooks/usePermissions';
import { apiErrorMessage } from '../../../utils/apiError';
import { today } from '../../../utils/dateUtils';
import { getBooks, getNextPlace, placeWork } from '../api';
import { bookName, num, plural } from '../format';
import type { Book, BookEntry, NextPlace } from '../types';

export interface PlaceableWork {
  id: string;
  folio?: string;
  status: string;
  client_name?: string;
  book?: BookEntry;
}

interface PlaceModalProps {
  work: PlaceableWork;
  cancelLabel?: string;
  onClose: () => void;
  onSaved: () => void;
}

const text = (n?: number) => (n ? String(n) : '');

/**
 * Le da a una escritura su lugar en un libro. Asentar es ponerle número y folios (solo
 * los administradores); apartar es decir en qué libro irá cuando esté lista.
 */
export const PlaceModal = ({ work, cancelLabel, onClose, onSaved }: PlaceModalProps) => {
  const { isAdmin } = usePermissions();
  const current = work.book;
  const isSeated = !!current?.deed_number;
  const mustSeat = work.status === 'APPROVED' || isSeated;

  const [books, setBooks] = useState<Book[] | null>(null);
  const [bookId, setBookId] = useState('');
  const [seats, setSeats] = useState(isAdmin && mustSeat);
  const [next, setNext] = useState<NextPlace | null>(null);
  const [fields, setFields] = useState({ number: '', first: '', last: '', date: today(), didNotPass: false });
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getBooks()
      .then((all) => {
        if (!active) return;
        const open = all.filter((b) => !b.closed_on);
        setBooks(open);
        setBookId((open.find((b) => b.id === current?.book_id) ?? open.find((b) => b.kind === 'ORDINARY') ?? open[0])?.id ?? '');
      })
      .catch((err) => {
        if (!active) return;
        setBooks([]);
        setError(apiErrorMessage(err, 'No se pudieron cargar los libros.'));
      });
    return () => {
      active = false;
    };
  }, [current?.book_id]);

  // Propone el número y los folios que siguen; si ya está en ese libro, deja los suyos.
  useEffect(() => {
    if (!bookId || !seats) return;
    let active = true;
    const keeps = isSeated && bookId === current?.book_id;
    getNextPlace(bookId, work.id)
      .then((place) => {
        if (!active) return;
        setNext(place);
        setFields((f) =>
          keeps
            ? {
                number: text(current?.deed_number),
                first: text(current?.first_folio),
                last: text(current?.last_folio),
                date: current?.deed_date?.slice(0, 10) ?? f.date,
                didNotPass: !!current?.did_not_pass,
              }
            : { ...f, number: text(place.deed_number), first: text(place.first_folio), last: text(place.last_folio) }
        );
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, 'No se pudo consultar el libro.'));
      });
    return () => {
      active = false;
    };
  }, [bookId, seats, work.id, isSeated, current]);

  const book = books?.find((b) => b.id === bookId);
  const used = Number(fields.last) - Number(fields.first) + 1;
  const outside = !!book && !!fields.first && !!fields.last && (Number(fields.first) < book.first_folio || Number(fields.last) > book.last_folio);

  const hint = useMemo(() => {
    if (!next || !book) return '';
    const parts = [];
    if (next.pages > 0) parts.push(`El documento tiene ${plural(next.pages, 'página', 'páginas')}: ${plural(Math.ceil(next.pages / 2), 'folio', 'folios')} por ambos lados.`);
    parts.push(next.free_folios > 0 ? `Quedan ${plural(next.free_folios, 'folio libre', 'folios libres')} en este libro.` : 'Este libro ya no tiene folios libres.');
    return parts.join(' ');
  }, [next, book]);

  const setNumber = (field: 'number' | 'first' | 'last') => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields({ ...fields, [field]: e.target.value.replace(/\D/g, '').slice(0, 7) });

  const isValid = !!book && (!seats || (!!fields.number && !!fields.first && used > 0 && !!fields.date && !outside));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsBusy(true);
    try {
      await placeWork(work.id, {
        book_id: bookId,
        ...(seats && {
          deed_number: Number(fields.number),
          first_folio: Number(fields.first),
          last_folio: Number(fields.last),
          deed_date: fields.date,
          did_not_pass: fields.didNotPass,
        }),
      });
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar.'));
      setIsBusy(false);
    }
  };

  return (
    <Modal title={seats ? 'Asentar en un' : 'Apartar en un'} word="Libro" onClose={onClose}>
      <p className="text-sm text-gray-500 mb-6">
        Expediente <strong className="text-gray-700">{work.folio || 'sin número'}</strong>
        {work.client_name && <> de <strong className="text-gray-700">{work.client_name}</strong></>}
      </p>
      <ErrorNote>{error}</ErrorNote>

      {books === null ? (
        <p className="py-8 text-center text-sm text-gray-400">Cargando libros…</p>
      ) : books.length === 0 ? (
        !error && (
          <p className="py-6 text-center text-sm text-gray-600">
            No hay ningún libro abierto.{' '}
            {isAdmin ? <Link to="/libros" className="font-semibold text-primary underline">Abrir uno</Link> : 'El notario o un administrador tiene que abrir uno.'}
          </p>
        )
      ) : (
        <form onSubmit={submit}>
          <div className="mb-6">
            <label htmlFor="place-book" className={fieldLabel}>Libro</label>
            <select id="place-book" value={bookId} onChange={(e) => setBookId(e.target.value)} className={`${fieldInput} cursor-pointer`}>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {bookName(b.kind, b.number)} — folios {num(b.first_folio)} a {num(b.last_folio)}
                </option>
              ))}
            </select>
          </div>

          {isAdmin && !mustSeat && (
            <div className="grid grid-cols-2 rounded-lg overflow-hidden border border-gray-200 mb-6">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={seats === value}
                  onClick={() => setSeats(value)}
                  className={`py-2.5 text-sm font-medium transition-colors ${seats === value ? 'bg-[#3d3d3d] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  {value ? 'Con número y folios' : 'Solo apartar'}
                </button>
              ))}
            </div>
          )}

          {seats ? (
            <>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                <div>
                  <label htmlFor="place-number" className={fieldLabel}>Escritura número</label>
                  <input id="place-number" inputMode="numeric" value={fields.number} onChange={setNumber('number')} className={fieldInput} />
                </div>
                <div>
                  <label htmlFor="place-date" className={fieldLabel}>Fecha</label>
                  <input id="place-date" type="date" max={today()} value={fields.date} onChange={(e) => setFields({ ...fields, date: e.target.value })} className={fieldInput} />
                </div>
                <div>
                  <label htmlFor="place-first" className={fieldLabel}>Del folio</label>
                  <input id="place-first" inputMode="numeric" value={fields.first} onChange={setNumber('first')} className={fieldInput} />
                </div>
                <div>
                  <label htmlFor="place-last" className={fieldLabel}>Al folio</label>
                  <input id="place-last" inputMode="numeric" value={fields.last} onChange={setNumber('last')} className={fieldInput} />
                </div>
              </div>
              <p className={`mt-3 text-xs ${outside ? 'text-red-600 font-medium' : 'text-gray-500'}`} aria-live="polite">
                {outside && book ? `No cabe: este libro va del folio ${num(book.first_folio)} al ${num(book.last_folio)}.` : hint}
              </p>
              <label className="flex items-center gap-2.5 mt-5 text-sm text-gray-600 cursor-pointer">
                <input type="checkbox" checked={fields.didNotPass} onChange={(e) => setFields({ ...fields, didNotPass: e.target.checked })} className="w-4 h-4 accent-primary" />
                No pasó (conserva su número y sus folios)
              </label>
            </>
          ) : (
            <p className="text-sm text-gray-500">El número y los folios se ponen después, cuando la escritura esté lista.</p>
          )}

          <ModalButtons onCancel={onClose} cancelLabel={cancelLabel} submitLabel={seats ? 'Asentar' : 'Apartar'} isBusy={isBusy} disabled={!isValid} />
        </form>
      )}
    </Modal>
  );
};
