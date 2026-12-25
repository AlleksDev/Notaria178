import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Pencil, Search, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { Modal, ModalButtons, ErrorNote } from '../../../components/Modal';
import { Pagination } from '../../../components/Pagination';
import { fieldInput, fieldLabel } from '../../../components/fieldStyles';
import { usePermissions } from '../../../hooks/usePermissions';
import { apiErrorMessage } from '../../../utils/apiError';
import { formatDay, today } from '../../../utils/dateUtils';
import { closeBook, deleteBook, getBook, reopenBook } from '../api';
import { BookFormModal } from '../components/BookFormModal';
import { BookIndex } from '../components/BookIndex';
import { FolioStrip } from '../components/FolioStrip';
import { PlaceModal, type PlaceableWork } from '../components/PlaceModal';
import { bookName, folioRange, longDay, num, partyName, plain, plural, shortDay } from '../format';
import type { BookDetail, BookRow } from '../types';

const PAGE = 20;

type Tab = 'deeds' | 'index';
type Dialog = 'edit' | 'close' | 'reopen' | 'delete' | null;

const people = (row: BookRow) => (row.parties?.length ? row.parties.map(partyName) : [row.client_name ?? '']).join(', ');

export const BookPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isSuperAdmin } = usePermissions();
  const [book, setBook] = useState<BookDetail | null>(null);
  const [error, setError] = useState('');
  const [params, setParams] = useSearchParams();
  const [{ tab, filter, page }, setView] = useState(() => ({
    tab: (params.get('ver') === 'indice' ? 'index' : 'deeds') as Tab,
    filter: params.get('q') ?? '',
    page: Math.max(1, Number(params.get('pagina')) || 1),
  }));
  const listRef = useRef<HTMLDivElement>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [seating, setSeating] = useState<PlaceableWork | null>(null);

  const load = useCallback(async () => {
    try {
      setBook(await getBook(id));
      setError('');
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo abrir el libro.'));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const { seated, reserved, shown } = useMemo(() => {
    const rows = book?.rows ?? [];
    const inBook = rows.filter((r) => r.deed_number);
    const words = plain(filter.replace(/,/g, '')).split(/\s+/).filter(Boolean);
    const matches = (row: BookRow) => {
      const content = plain([row.work_folio, people(row), row.client_name, ...(row.acts ?? [])].join(' '));
      return words.every(
        (w) => content.includes(w) || String(row.deed_number) === w || (Number(w) >= (row.first_folio ?? Infinity) && Number(w) <= (row.last_folio ?? 0))
      );
    };
    return { seated: inBook, reserved: rows.filter((r) => !r.deed_number), shown: words.length ? inBook.filter(matches) : inBook };
  }, [book, filter]);

  // Se guarda en la dirección para que, al volver de una escritura, el libro siga donde estaba.
  const show = (changes: { tab?: Tab; filter?: string; page?: number }) => {
    const next = { tab, filter, page: 1, ...changes };
    setView(next);
    setParams(
      {
        ...(next.tab === 'index' && { ver: 'indice' }),
        ...(next.filter && { q: next.filter }),
        ...(next.page > 1 && { pagina: String(next.page) }),
      },
      { replace: true }
    );
    if (changes.page) listRef.current?.scrollIntoView();
  };

  const act = async (action: () => Promise<unknown>, after: () => void) => {
    setIsBusy(true);
    setError('');
    try {
      await action();
      after();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar el cambio.'));
    } finally {
      setIsBusy(false);
      setDialog(null);
    }
  };

  if (!book) {
    return error ? (
      <div className="py-20 text-center">
        <p role="alert" className="text-gray-600">{error}</p>
        <Link to="/libros" className="inline-block mt-3 text-sm font-semibold text-primary underline">Ver los libros</Link>
      </div>
    ) : (
      <p className="py-20 text-center text-sm text-gray-400">Abriendo el libro…</p>
    );
  }

  const name = bookName(book.kind, book.number);
  const total = book.last_folio - book.first_folio + 1;
  const isClosed = !!book.closed_on;
  const isEmpty = book.rows.length === 0;
  const pages = Math.ceil(shown.length / PAGE);
  const from = (Math.min(page, Math.max(1, pages)) - 1) * PAGE;

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div className="flex items-start gap-4">
          <Link to="/libros" className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
            <ArrowLeft size={16} />
            Libros
          </Link>
          <div>
            <h1 className="flex items-center gap-3 text-xl font-bold text-gray-800">
              {name}
              <span className={`px-3 py-0.5 rounded-full text-xs font-semibold ${isClosed ? 'bg-gray-200 text-gray-600' : 'bg-green-100 text-green-700'}`}>
                {isClosed ? 'Cerrado' : 'En uso'}
              </span>
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Se abrió el {formatDay(book.opened_on, longDay)}
              {book.closed_on && ` y se cerró el ${formatDay(book.closed_on, longDay)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && isEmpty && !isClosed && (
            <button onClick={() => setDialog('delete')} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              <Trash2 size={15} />
              Borrar
            </button>
          )}
          {isAdmin && !isClosed && (
            <button onClick={() => setDialog('edit')} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              <Pencil size={15} />
              Editar
            </button>
          )}
          {isSuperAdmin && (
            <button onClick={() => setDialog(isClosed ? 'reopen' : 'close')} className="px-4 py-2 rounded-lg border border-primary text-sm font-semibold text-primary hover:bg-primary hover:text-white transition-colors">
              {isClosed ? 'Volver a abrir' : 'Cerrar libro'}
            </button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg print:hidden">{error}</p>}

      <div className="bg-white rounded-xl border border-gray-200 px-5 py-5 print:hidden">
        <FolioStrip book={book} rows={seated} />
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 mt-3 text-sm text-gray-500">
          <span>Folio {num(book.first_folio)}</span>
          <span className="text-gray-700">
            <strong>{num(book.used_folios)}</strong> de {num(total)} folios usados
          </span>
          <span>Folio {num(book.last_folio)}</span>
        </div>
      </div>

      {reserved.length > 0 && (
        <section aria-labelledby="reserved" className="bg-white rounded-xl border border-gray-200 px-5 py-4 print:hidden">
          <h2 id="reserved" className="text-sm font-bold text-gray-800">Apartadas, todavía sin número</h2>
          <ul className="mt-1 divide-y divide-gray-100">
            {reserved.map((row, i) => (
              <li key={row.work_id ?? i} className="flex items-center gap-4 py-2.5 text-sm">
                {row.restricted ? (
                  <span className="flex items-center gap-2 text-gray-400"><Lock size={14} /> No tienes permiso para verla</span>
                ) : (
                  <>
                    <Link to={`/works/${row.work_id}`} className="flex-1 min-w-0 truncate text-gray-700 hover:text-primary">
                      <strong>{people(row)}</strong> · {row.acts?.join(', ')}
                    </Link>
                    {isAdmin && (
                      <button
                        onClick={() => setSeating({
                          id: row.work_id!, folio: row.work_folio, status: row.work_status!, client_name: row.client_name,
                          book: { book_id: book.id, book_kind: book.kind, book_number: book.number, book_closed: isClosed, did_not_pass: false },
                        })}
                        className="px-4 py-1.5 rounded-lg border border-primary text-primary font-semibold hover:bg-primary hover:text-white transition-colors"
                      >
                        Asentar
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div ref={listRef} className="flex flex-wrap items-center gap-3 scroll-mt-4 print:hidden">
        <div className="flex rounded-lg overflow-hidden border border-gray-200">
          {([['deeds', `Escrituras (${num(seated.length)})`], ['index', 'Índice alfabético']] as const).map(([key, label]) => (
            <button key={key} aria-pressed={tab === key} onClick={() => show({ tab: key })} className={`px-5 py-2.5 text-sm font-medium transition-colors ${tab === key ? 'bg-[#3d3d3d] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
              {label}
            </button>
          ))}
        </div>
        {tab === 'deeds' && seated.length > 0 && (
          <div className="flex flex-1 flex-wrap items-center justify-end gap-x-5 gap-y-2 min-w-64">
            <Link to={`/buscador?libro=${book.id}${filter.trim() ? `&q=${encodeURIComponent(filter.trim())}` : ''}`} className="text-sm font-medium text-primary hover:underline">
              Buscar también en los documentos
            </Link>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Buscar en este libro</span>
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input value={filter} onChange={(e) => show({ filter: e.target.value })} placeholder="Número, folio, nombre o acto" className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </label>
          </div>
        )}
      </div>

      {tab === 'index' ? (
        <BookIndex book={book} page={page} onPage={(to) => show({ page: to })} />
      ) : (
        <>
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {shown.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-gray-500">
              {seated.length ? 'Ninguna escritura de este libro coincide.' : 'Este libro todavía no tiene escrituras asentadas.'}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="hidden lg:table-header-group text-left text-xs text-gray-500">
                <tr className="border-b border-gray-200">
                  <th className="px-5 py-3 font-semibold">Escritura</th>
                  <th className="px-3 py-3 font-semibold">Folios</th>
                  <th className="px-3 py-3 font-semibold">Fecha</th>
                  <th className="px-3 py-3 font-semibold">Comparecientes</th>
                  <th className="px-5 py-3 font-semibold">Acto</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(from, from + PAGE).map((row, i) => {
                  // La numeración va corrida: si se brinca un número o un folio, se avisa.
                  const before = shown === seated && from + i > 0 ? seated[from + i - 1] : null;
                  const missing = before ? gap(before, row) : '';
                  return (
                    <Fragment key={row.deed_number}>
                      {missing && (
                        <tr className="bg-amber-50 text-amber-800">
                          <td colSpan={5} className="px-5 py-1.5 text-xs font-medium">{missing}</td>
                        </tr>
                      )}
                      <tr
                        onClick={row.work_id ? () => navigate(`/works/${row.work_id}`) : undefined}
                        className={`flex flex-wrap lg:table-row px-5 py-3 lg:p-0 border-t border-gray-100 ${row.work_id ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                      >
                        <td className="w-1/2 lg:w-auto lg:px-5 lg:py-3 font-bold tabular-nums text-gray-800">
                          {row.work_id ? (
                            <Link to={`/works/${row.work_id}`} onClick={(e) => e.stopPropagation()} className="hover:text-primary">{num(row.deed_number!)}</Link>
                          ) : num(row.deed_number!)}
                        </td>
                        <td className="w-1/2 lg:w-auto text-right lg:text-left lg:px-3 lg:py-3 tabular-nums text-gray-600 whitespace-nowrap">{folioRange(row.first_folio!, row.last_folio!)}</td>
                        {row.restricted ? (
                          <td colSpan={3} className="w-full lg:w-auto lg:px-3 lg:py-3 text-gray-400">
                            <span className="inline-flex items-center gap-2"><Lock size={14} /> No tienes permiso para verla</span>
                          </td>
                        ) : (
                          <>
                            <td className="w-full lg:w-auto order-last lg:order-none lg:px-3 lg:py-3 text-gray-500 whitespace-nowrap">{row.deed_date && formatDay(row.deed_date, shortDay)}</td>
                            <td className="w-full lg:w-auto lg:px-3 lg:py-3 text-gray-700">{people(row)}</td>
                            <td className="w-full lg:w-auto lg:px-5 lg:py-3 text-gray-600">
                              {row.did_not_pass && <span className="mr-2 px-2 py-0.5 rounded-full bg-gray-200 text-xs font-semibold text-gray-600">No pasó</span>}
                              {row.acts?.join(', ')}
                            </td>
                          </>
                        )}
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
        <Pagination page={from / PAGE + 1} pages={pages} onChange={(to) => show({ page: to })} />
        </>
      )}

      {dialog === 'edit' && <BookFormModal books={[]} book={book} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); load(); }} />}
      {dialog === 'close' && (
        <CloseModal book={book} reserved={reserved.length} onClose={() => setDialog(null)} onClosed={() => { setDialog(null); load(); }} />
      )}
      <ConfirmModal
        isOpen={dialog === 'reopen'}
        title={`Volver a abrir el ${name.toLowerCase()}`}
        message="Se podrán asentar y corregir escrituras en él otra vez. Queda anotado en el historial."
        confirmLabel="Volver a abrir"
        isLoading={isBusy}
        onConfirm={() => act(() => reopenBook(book.id), load)}
        onCancel={() => setDialog(null)}
      />
      <ConfirmModal
        isOpen={dialog === 'delete'}
        title={`Borrar el ${name.toLowerCase()}`}
        message="Está vacío, así que no se pierde ninguna escritura."
        confirmLabel="Borrar"
        variant="danger"
        isLoading={isBusy}
        onConfirm={() => act(() => deleteBook(book.id), () => navigate('/libros', { replace: true }))}
        onCancel={() => setDialog(null)}
      />
      {seating && <PlaceModal work={seating} onClose={() => setSeating(null)} onSaved={() => { setSeating(null); load(); }} />}
    </div>
  );
};

const gap = (before: BookRow, row: BookRow) => {
  const skipped = (from: number, to: number, one: string, many: string) =>
    to < from ? '' : from === to ? `${one} ${num(from)}` : `${many} ${num(from)} a ${num(to)}`;
  const parts = [
    skipped(before.deed_number! + 1, row.deed_number! - 1, 'la escritura', 'las escrituras'),
    skipped(before.last_folio! + 1, row.first_folio! - 1, 'el folio', 'los folios'),
  ].filter(Boolean);
  return parts.length ? `Aquí se brincó ${parts.join(' y ')}` : '';
};

interface CloseModalProps {
  book: BookDetail;
  reserved: number;
  onClose: () => void;
  onClosed: () => void;
}

const CloseModal = ({ book, reserved, onClose, onClosed }: CloseModalProps) => {
  const [closedOn, setClosedOn] = useState(today());
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const free = book.last_folio - book.first_folio + 1 - book.used_folios;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    setError('');
    try {
      await closeBook(book.id, closedOn);
      onClosed();
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo cerrar el libro.'));
      setIsBusy(false);
    }
  };

  return (
    <Modal title="Cerrar" word={bookName(book.kind, book.number)} size="md" onClose={onClose}>
      <form onSubmit={submit}>
        <ErrorNote>{error}</ErrorNote>
        <ul className="mb-6 space-y-2 text-sm text-gray-600 list-disc pl-5">
          <li>Ya no se podrá asentar ni corregir nada en él.</li>
          {free > 0 && <li>Quedan {plural(free, 'folio sin usar', 'folios sin usar')}.</li>}
          {reserved > 0 && <li>{reserved === 1 ? 'La escritura apartada quedará' : `Las ${num(reserved)} escrituras apartadas quedarán`} sin libro, para pasar al siguiente.</li>}
        </ul>
        <label htmlFor="closed-on" className={fieldLabel}>Fecha de cierre</label>
        <input id="closed-on" type="date" min={book.opened_on.slice(0, 10)} max={today()} value={closedOn} onChange={(e) => setClosedOn(e.target.value)} className={fieldInput} />
        <ModalButtons onCancel={onClose} submitLabel="Cerrar libro" busyLabel="Cerrando…" isBusy={isBusy} disabled={!closedOn} />
      </form>
    </Modal>
  );
};
