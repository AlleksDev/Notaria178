import { useState } from 'react';
import { Modal, ModalButtons, ErrorNote } from '../../../components/Modal';
import { fieldInput, fieldLabel } from '../../../components/fieldStyles';
import { apiErrorMessage } from '../../../utils/apiError';
import { today } from '../../../utils/dateUtils';
import { openBook, updateBook } from '../api';
import type { Book, BookKind } from '../types';

const FOLIOS_PER_BOOK = 200;

/** El que sigue: continúa los folios, o empieza en 1 si así se numeró el anterior. */
const suggest = (books: Book[], kind: BookKind) => {
  const last = books.filter((b) => b.kind === kind).sort((a, b) => b.number - a.number)[0];
  if (!last) return { number: '', first: '1', last: String(FOLIOS_PER_BOOK) };
  const restarts = last.number > 1 && last.first_folio === 1;
  const first = restarts ? 1 : last.last_folio + 1;
  return { number: String(last.number + 1), first: String(first), last: String(first + last.last_folio - last.first_folio) };
};

interface BookFormModalProps {
  /** Los que ya existen, para proponer el que sigue. */
  books: Book[];
  /** Con libro se edita; sin él, se abre uno nuevo. */
  book?: Book;
  onClose: () => void;
  onSaved: () => void;
}

export const BookFormModal = ({ books, book, onClose, onSaved }: BookFormModalProps) => {
  const [kind, setKind] = useState<BookKind>(book?.kind ?? 'ORDINARY');
  const [fields, setFields] = useState(() =>
    book
      ? { number: String(book.number), first: String(book.first_folio), last: String(book.last_folio) }
      : suggest(books, 'ORDINARY')
  );
  const [openedOn, setOpenedOn] = useState(book?.opened_on.slice(0, 10) ?? today());
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const set = (field: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields({ ...fields, [field]: e.target.value.replace(/\D/g, '').slice(0, 7) });

  const pickKind = (next: BookKind) => {
    setKind(next);
    setFields(suggest(books, next));
  };

  const total = Number(fields.last) - Number(fields.first) + 1;
  const isValid = !!fields.number && !!fields.first && total > 0 && !!openedOn;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsBusy(true);
    const form = {
      kind,
      number: Number(fields.number),
      first_folio: Number(fields.first),
      last_folio: Number(fields.last),
      opened_on: openedOn,
    };
    try {
      await (book ? updateBook(book.id, form) : openBook(form));
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar el libro.'));
      setIsBusy(false);
    }
  };

  return (
    <Modal title={book ? 'Editar' : 'Abrir'} word="Libro" size="md" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorNote>{error}</ErrorNote>

        {!book && (
          <fieldset className="mb-6">
            <legend className={fieldLabel}>Protocolo</legend>
            <div className="grid grid-cols-2 rounded-lg overflow-hidden border border-gray-200">
              {(['ORDINARY', 'SPECIAL'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => pickKind(k)}
                  className={`py-2.5 text-sm font-medium transition-colors ${
                    kind === k ? 'bg-[#3d3d3d] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {k === 'ORDINARY' ? 'Ordinario' : 'Especial'}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <div>
            <label htmlFor="book-number" className={fieldLabel}>Número de libro</label>
            <input id="book-number" inputMode="numeric" value={fields.number} onChange={set('number')} placeholder="Ej. 42" className={fieldInput} autoFocus />
          </div>
          <div>
            <label htmlFor="book-opened" className={fieldLabel}>Fecha de apertura</label>
            <input id="book-opened" type="date" max={today()} value={openedOn} onChange={(e) => setOpenedOn(e.target.value)} className={fieldInput} />
          </div>
          <div>
            <label htmlFor="book-first" className={fieldLabel}>Del folio</label>
            <input id="book-first" inputMode="numeric" value={fields.first} onChange={set('first')} className={fieldInput} />
          </div>
          <div>
            <label htmlFor="book-last" className={fieldLabel}>Al folio</label>
            <input id="book-last" inputMode="numeric" value={fields.last} onChange={set('last')} className={fieldInput} />
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500" aria-live="polite">
          {fields.first && fields.last ? (total > 0 ? `${total.toLocaleString('es-MX')} folios en total.` : 'El último folio va después del primero.') : ' '}
        </p>

        <ModalButtons onCancel={onClose} submitLabel={book ? 'Guardar' : 'Abrir libro'} isBusy={isBusy} disabled={!isValid} />
      </form>
    </Modal>
  );
};
