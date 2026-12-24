import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { usePermissions } from '../../../hooks/usePermissions';
import { apiErrorMessage } from '../../../utils/apiError';
import { formatDay } from '../../../utils/dateUtils';
import { removeWork } from '../../books/api';
import { bookName, folioRange, longDay, num } from '../../books/format';
import type { WorkDetail } from '../types';

interface BookSectionProps {
  work: WorkDetail;
  onPlace: () => void;
  onChanged: () => void;
  onError: (message: string) => void;
}

/** El lugar de la escritura en el protocolo: sin libro, apartada o asentada. */
export const BookSection = ({ work, onPlace, onChanged, onError }: BookSectionProps) => {
  const { isAdmin } = usePermissions();
  const [asksRemove, setAsksRemove] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { book } = work;
  const isSeated = !!book?.deed_number;
  const isApproved = work.status === 'APPROVED';
  // Asentada o aprobada, solo los administradores; antes, quien lleva el expediente.
  const canChange = !work.read_only && !book?.book_closed && (isAdmin || (!isSeated && !isApproved));
  const name = book && bookName(book.book_kind, book.book_number);

  const remove = async () => {
    setIsBusy(true);
    try {
      await removeWork(work.id);
      onChanged();
    } catch (err) {
      onError(apiErrorMessage(err, 'No se pudo quitar del libro.'));
    } finally {
      setIsBusy(false);
      setAsksRemove(false);
    }
  };

  return (
    <div>
      {!book ? (
        <p className="text-sm text-gray-500">
          {isApproved ? 'Ya está aprobada; falta darle su número y sus folios.' : 'Todavía no está en ningún libro.'}
        </p>
      ) : (
        <dl className="flex flex-col gap-3 text-sm">
          {isSeated && (
            <Item label="Escritura">
              {num(book.deed_number!)}
              {book.did_not_pass && <span className="ml-2 px-2 py-0.5 rounded-full bg-gray-200 text-xs text-gray-600">No pasó</span>}
            </Item>
          )}
          <Item label="Libro">
            <Link to={`/libros/${book.book_id}`} className="text-primary hover:underline">{name}</Link>
            {!isSeated && <span className="font-normal text-gray-500"> · apartada, sin número todavía</span>}
          </Item>
          {isSeated && <Item label="Folios">{folioRange(book.first_folio!, book.last_folio!)}</Item>}
          {book.deed_date && <Item label="Fecha">{formatDay(book.deed_date, longDay)}</Item>}
        </dl>
      )}
      {canChange && (
        <div className="flex items-center gap-4 mt-4">
          <button onClick={onPlace} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${isSeated ? 'border border-gray-300 text-gray-600 hover:bg-gray-50' : 'bg-primary text-white hover:bg-primary-hover'}`}>
            {isSeated ? 'Corregir' : isAdmin && (isApproved || book) ? 'Asentar en el libro' : book ? 'Cambiar de libro' : 'Poner en un libro'}
          </button>
          {book && <button onClick={() => setAsksRemove(true)} className="text-sm font-medium text-gray-500 hover:text-primary hover:underline">Quitar</button>}
        </div>
      )}
      {book?.book_closed && <p className="mt-3 text-xs text-gray-500">El libro ya está cerrado.</p>}
      <ConfirmModal
        isOpen={asksRemove}
        title={`Quitar del ${name?.toLowerCase()}`}
        message={isSeated ? `La escritura ${num(book!.deed_number!)} dejará libre su número y sus folios. Queda anotado en el historial.` : 'Dejará de estar apartada en ese libro.'}
        confirmLabel="Quitar"
        variant={isSeated ? 'danger' : 'default'}
        isLoading={isBusy}
        onConfirm={remove}
        onCancel={() => setAsksRemove(false)}
      />
    </div>
  );
};

const Item = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-baseline gap-3">
    <dt className="text-gray-400 min-w-[100px] flex-shrink-0">{label}</dt>
    <dd className="font-semibold text-gray-700 tabular-nums">{children}</dd>
  </div>
);
