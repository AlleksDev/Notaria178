import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { Pagination } from '../../../components/Pagination';
import { NOTARIA_NAME } from '../../../config/brand';
import { formatDay } from '../../../utils/dateUtils';
import { bookName, folioRange, indexName, num, plain, shortDay } from '../format';
import type { BookDetail } from '../types';

const PAGE = 20;

interface BookIndexProps {
  book: BookDetail;
  page: number;
  onPage: (page: number) => void;
}

/** Índice del libro por apellidos de los comparecientes (Ley del Notariado, art. 146). */
export const BookIndex = ({ book, page, onPage }: BookIndexProps) => {
  const { entries, hidden } = useMemo(() => {
    const seated = book.rows.filter((r) => r.deed_number);
    const list = seated
      .filter((r) => !r.restricted)
      .flatMap((row) =>
        (row.parties?.length ? row.parties.map((p) => ({ name: indexName(p), role: p.role })) : [{ name: row.client_name ?? '', role: undefined }]).map(
          (person) => ({ ...person, row })
        )
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'es') || (a.row.deed_number ?? 0) - (b.row.deed_number ?? 0));
    return { entries: list, hidden: seated.filter((r) => r.restricted).length };
  }, [book]);

  const pages = Math.ceil(entries.length / PAGE);
  const from = (Math.min(page, Math.max(1, pages)) - 1) * PAGE;

  return (
    <>
    <section className="bg-white rounded-xl border border-gray-200 overflow-hidden print:border-0 print:rounded-none">
      <div className="hidden print:block pb-4">
        <p className="text-lg font-bold">Índice del {bookName(book.kind, book.number).toLowerCase()}</p>
        <p className="text-sm">{NOTARIA_NAME} · folios {folioRange(book.first_folio, book.last_folio)}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 print:hidden">
        <p className="text-sm text-gray-500">
          Por apellidos de los comparecientes.
          {hidden > 0 && ` ${hidden === 1 ? 'Falta una escritura que no puedes ver' : `Faltan ${num(hidden)} escrituras que no puedes ver`}.`}
        </p>
        <button onClick={() => window.print()} disabled={!entries.length} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors">
          <Printer size={16} />
          Imprimir
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-gray-500">El índice se llena solo al asentar escrituras.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm print:text-[11px] print:leading-tight">
            <thead className="text-left text-xs text-gray-500">
              <tr className="border-b border-gray-200">
                <th className="px-5 py-3 print:px-2 print:py-1.5 font-semibold">Nombre</th>
                <th className="px-3 py-3 print:px-2 print:py-1.5 font-semibold">Acto</th>
                <th className="px-3 py-3 print:px-2 print:py-1.5 font-semibold text-right">Escritura</th>
                <th className="px-3 py-3 print:px-2 print:py-1.5 font-semibold">Fecha</th>
                <th className="px-5 py-3 print:px-2 print:py-1.5 font-semibold text-right whitespace-nowrap">Folio inicial</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(({ name, role, row }, i) => {
                const letter = plain(name).charAt(0).toUpperCase();
                const isFirst = i === 0 || plain(entries[i - 1].name).charAt(0).toUpperCase() !== letter;
                // En pantalla va por páginas; impreso sale completo.
                const isOnPage = i >= from && i < from + PAGE;
                return (
                  <tr key={i} className={`break-inside-avoid ${isOnPage ? '' : 'hidden print:table-row'} ${isFirst && i > 0 ? 'border-t border-gray-200' : ''}`}>
                    <td className="px-5 print:px-2 py-2.5 print:py-1">
                      <span className="flex items-baseline gap-3">
                        <span className="w-4 flex-shrink-0 font-bold text-primary">{isFirst ? letter : i === from && <span className="print:hidden">{letter}</span>}</span>
                        <span>
                          <Link to={`/works/${row.work_id}`} className="font-medium text-gray-800 hover:text-primary hover:underline">{name}</Link>
                          {role && <span className="text-gray-500"> · {role}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 print:px-2 py-2.5 print:py-1 text-gray-600">{row.did_not_pass ? 'No pasó' : row.acts?.join(', ')}</td>
                    <td className="px-3 print:px-2 py-2.5 print:py-1 text-right tabular-nums">{num(row.deed_number!)}</td>
                    <td className="px-3 print:px-2 py-2.5 print:py-1 text-gray-600 whitespace-nowrap">{row.deed_date && formatDay(row.deed_date, shortDay)}</td>
                    <td className="px-5 print:px-2 py-2.5 print:py-1 text-right tabular-nums">{num(row.first_folio!)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
    <Pagination page={from / PAGE + 1} pages={pages} onChange={onPage} />
    </>
  );
};
