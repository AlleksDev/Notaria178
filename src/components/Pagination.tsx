import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}

/** Siempre ocupa lo mismo, para que los botones no se muevan al avanzar. */
const slots = (page: number, pages: number): (number | null)[] => {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (pages <= 7) return range(1, pages);
  if (page <= 4) return [...range(1, 5), null, pages];
  if (page >= pages - 3) return [1, null, ...range(pages - 4, pages)];
  return [1, null, page - 1, page, page + 1, null, pages];
};

const arrow =
  'p-1.5 sm:p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';

/** El paginador de toda la app. Con una sola página no se muestra. */
export const Pagination = ({ page, pages, onChange, disabled = false }: PaginationProps) => {
  if (pages <= 1) return null;

  return (
    <nav aria-label="Páginas" className="flex items-center justify-center gap-1 sm:gap-2 print:hidden">
      <button type="button" aria-label="Página anterior" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1} className={arrow}>
        <ChevronLeft size={18} />
      </button>
      {slots(page, pages).map((number, i) =>
        number === null ? (
          <span key={`gap-${i}`} aria-hidden className="w-8 sm:w-9 text-center text-gray-400">…</span>
        ) : (
          <button
            key={number}
            type="button"
            aria-label={`Página ${number}`}
            aria-current={number === page ? 'page' : undefined}
            onClick={() => number !== page && onChange(number)}
            disabled={disabled && number !== page}
            className={`min-w-8 h-8 sm:min-w-9 sm:h-9 px-1 rounded-lg text-sm font-medium tabular-nums transition-colors ${
              number === page ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {number}
          </button>
        )
      )}
      <button type="button" aria-label="Página siguiente" onClick={() => onChange(page + 1)} disabled={disabled || page >= pages} className={arrow}>
        <ChevronRight size={18} />
      </button>
    </nav>
  );
};
