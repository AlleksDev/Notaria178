import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, KeyRound, Search, X } from 'lucide-react';
import { DocumentViewer } from '../../../components/DocumentViewer';
import { usePermissions } from '../../../hooks/usePermissions';
import { apiErrorMessage } from '../../../utils/apiError';
import { getBooks } from '../../books/api';
import { bookName, folios, num, partyName, plain } from '../../books/format';
import type { Book } from '../../books/types';
import { STATUS_LABELS } from '../../works/status';
import { requestSearchAccess, searchArchive } from '../api';
import { AccessModal } from '../components/AccessModal';
import { Excerpt, Highlight } from '../components/Highlight';
import type { SearchExcerpt, SearchHit, SearchResult, SearchScope, SearchWhere } from '../types';

const PLACES: { key: SearchWhere; label: string }[] = [
  { key: 'all', label: 'Todo' },
  { key: 'folio', label: 'Folio o número' },
  { key: 'names', label: 'Personas' },
  { key: 'text', label: 'Dentro de los documentos' },
];

const PAGE = 20;
const NO_BOOK = 'sin';

export const SearchPage = () => {
  const { isAdmin, isSuperAdmin } = usePermissions();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const place = (PLACES.find((p) => p.key === params.get('en'))?.key ?? 'all') as SearchWhere;
  const bookId = params.get('libro') ?? '';

  const [text, setText] = useState(query);
  const [books, setBooks] = useState<Book[]>([]);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState('');
  const [scope, setScope] = useState<SearchScope | null>(null);
  const [showsAccess, setShowsAccess] = useState(false);
  const [viewing, setViewing] = useState<SearchExcerpt | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getBooks().then(setBooks).catch(() => setBooks([]));
    // El alcance se avisa desde antes de buscar.
    searchArchive({ limit: 1 }).then((r) => setScope(r.scope)).catch(() => undefined);
  }, []);

  // La búsqueda vive en la dirección: al volver de un expediente sigue ahí.
  const [lastQuery, setLastQuery] = useState(query);
  if (lastQuery !== query) {
    setLastQuery(query);
    setText(query);
  }

  const request = useMemo(
    () => ({
      q: query,
      in: place,
      limit: PAGE,
      ...(bookId === NO_BOOK ? { no_book: true } : bookId ? { book_id: bookId } : {}),
    }),
    [query, place, bookId]
  );

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      if (!request.q) {
        setResult(null);
        setError('');
        return;
      }
      setIsSearching(true);
      setError('');
      try {
        const found = await searchArchive(request, controller.signal);
        setResult(found);
        setScope(found.scope);
      } catch (err) {
        if (controller.signal.aborted) return;
        setResult(null);
        setError(apiErrorMessage(err, 'No se pudo buscar. Revisa tu conexión e inténtalo otra vez.'));
      }
      if (!controller.signal.aborted) setIsSearching(false);
    };
    run();
    return () => controller.abort();
  }, [request]);

  const go = (changes: { q?: string; en?: string; libro?: string }) => {
    const next = { q: text.trim(), en: place as string, libro: bookId, ...changes };
    setParams(
      Object.fromEntries(Object.entries(next).filter(([key, value]) => value && !(key === 'en' && value === 'all')))
    );
  };

  const loadMore = async () => {
    if (!result) return;
    setIsSearching(true);
    try {
      const more = await searchArchive({ ...request, offset: result.data.length });
      setResult({ ...result, data: [...result.data, ...more.data] });
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudieron cargar más resultados.'));
    } finally {
      setIsSearching(false);
    }
  };

  const askAccess = async () => {
    try {
      await requestSearchAccess();
      setScope('REQUESTED');
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo enviar la solicitud.'));
    }
  };

  const words = useMemo(() => plain(query.replace(/["“”]/g, ' ')).split(/\s+/).filter((w) => w.length > 2), [query]);
  const chosenBook = books.find((b) => b.id === bookId);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-600">Buscador</h1>
        {isSuperAdmin && (
          <button onClick={() => setShowsAccess(true)} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
            <KeyRound size={16} />
            Permisos
          </button>
        )}
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go({});
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex gap-3">
          <label className="relative flex-1">
            <span className="sr-only">Qué buscar</span>
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
              autoFocus
              placeholder="Un folio, un nombre o una palabra del documento"
              className="w-full h-14 pl-12 pr-12 bg-white border border-gray-300 rounded-xl text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            {text && (
              <button
                type="button"
                aria-label="Limpiar"
                onClick={() => {
                  setText('');
                  go({ q: '' });
                  inputRef.current?.focus();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            )}
          </label>
          <button type="submit" className="h-14 px-7 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover transition-colors">Buscar</button>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Dónde buscar">
            {PLACES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={place === key}
                onClick={() => go({ en: key })}
                className={`px-4 py-2 rounded-full border text-sm font-medium transition-colors ${place === key ? 'bg-[#3d3d3d] border-[#3d3d3d] text-white' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-500">
            Libro
            <select value={bookId} onChange={(e) => go({ libro: e.target.value })} className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 cursor-pointer focus:outline-none focus:border-primary">
              <option value="">Todos</option>
              <option value={NO_BOOK}>Sin libro</option>
              {books.map((b) => <option key={b.id} value={b.id}>{bookName(b.kind, b.number)}</option>)}
            </select>
          </label>
        </div>
      </form>

      {!isSuperAdmin && scope && scope !== 'ALL' && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 rounded-lg bg-white border border-gray-200 text-sm text-gray-600">
          {isAdmin ? 'Buscas en los expedientes de tu oficina.' : 'Buscas solo en los expedientes que llevas.'}
          {scope === 'OWN' ? (
            <button onClick={askAccess} className="font-semibold text-primary hover:underline">Pedir permiso para buscar en todos</button>
          ) : (
            <span className="font-medium text-gray-800">Ya pediste permiso; falta que el notario lo autorice.</span>
          )}
        </p>
      )}

      {error && <p role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</p>}

      {!query && (
        <div className="py-10 text-sm text-gray-500">
          <p className="font-semibold text-gray-700">Puedes escribirlo como lo recuerdes:</p>
          <ul className="mt-3 space-y-2">
            {[
              ['folio 154', 'la escritura que ocupa ese folio'],
              ['garcia lopez', 'sin acentos y en cualquier orden'],
              ['"servidumbre de paso"', 'esa frase exacta, aunque el PDF esté escaneado'],
            ].map(([example, meaning]) => (
              <li key={example} className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-semibold text-gray-700">{example}</span>
                <span>{meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {query && result && (
        <section aria-live="polite" className={`transition-opacity ${isSearching ? 'opacity-50' : ''}`}>
          <p className="mb-3 text-sm text-gray-500">
            {result.total === 0 ? (
              <>No encontré «{query}»{chosenBook && ` en el ${bookName(chosenBook.kind, chosenBook.number).toLowerCase()}`}.</>
            ) : result.similar ? (
              <>No hay nada escrito exactamente así. Estos nombres se parecen:</>
            ) : (
              <>{result.total === 1 ? 'Una escritura' : `${num(result.total)} escrituras`}</>
            )}
          </p>
          {result.total === 0 && (bookId || place !== 'all') && (
            <button onClick={() => go({ libro: '', en: 'all' })} className="text-sm font-semibold text-primary hover:underline">Buscar en todo</button>
          )}
          <ul className="flex flex-col gap-3">
            {result.data.map((hit) => <Hit key={hit.id} hit={hit} words={words} onOpen={setViewing} />)}
          </ul>
          {result.data.length < result.total && (
            <button onClick={loadMore} disabled={isSearching} className="block mx-auto mt-6 px-6 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
              Ver más
            </button>
          )}
        </section>
      )}
      {query && !result && isSearching && <p className="py-10 text-center text-sm text-gray-400">Buscando…</p>}

      {query && result && result.reading !== 0 && place !== 'folio' && place !== 'names' && (
        <p className="text-xs text-gray-500">
          {result.reading < 0
            ? 'Este servidor no puede leer dentro de los documentos; se busca solo en folios, nombres y actos.'
            : `${result.reading === 1 ? 'Falta leer un documento' : `Faltan por leer ${num(result.reading)} documentos`}; en cuanto termine, también saldrán aquí.`}
        </p>
      )}

      {showsAccess && <AccessModal onClose={() => setShowsAccess(false)} />}
      {viewing && <DocumentViewer id={viewing.document_id} name={viewing.document_name} page={viewing.page} onClose={() => setViewing(null)} />}
    </div>
  );
};

interface HitProps {
  hit: SearchHit;
  words: string[];
  onOpen: (excerpt: SearchExcerpt) => void;
}

const Hit = ({ hit, words, onOpen }: HitProps) => {
  const { book } = hit;
  const status = STATUS_LABELS[hit.status];
  const parties = hit.parties.map((p) => ({ name: partyName(p), role: p.role }));
  // El cliente casi siempre comparece; solo se agrega si no está entre ellos.
  const names = parties.some((p) => plain(p.name) === plain(hit.client_name)) ? parties : [{ name: hit.client_name, role: parties.length ? 'cliente' : undefined }, ...parties];

  return (
    <li className="bg-white rounded-xl border border-gray-200 px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <Link to={`/works/${hit.id}`} className="text-base font-bold text-gray-800 hover:text-primary hover:underline">
          {book?.deed_number ? `Escritura ${num(book.deed_number)}` : `Expediente ${hit.folio || 'sin número'}`}
        </Link>
        <span className="text-sm text-gray-500">
          {book?.deed_number
            ? `${bookName(book.book_kind, book.book_number)}, ${folios(book.first_folio!, book.last_folio!)}`
            : book ? `Apartada en el ${bookName(book.book_kind, book.book_number).toLowerCase()}` : 'Sin libro'}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-700">
        {names.map((p, i) => (
          <span key={i}>
            {i > 0 && ', '}
            <span className="font-semibold"><Highlight text={p.name} words={words} /></span>
            {p.role && <span className="text-gray-500"> ({p.role.toLowerCase()})</span>}
          </span>
        ))}
      </p>
      <p className="mt-0.5 text-sm text-gray-500">
        <Highlight text={hit.acts.join(', ')} words={words} />
        {status && <> · {status}</>}
        {hit.branch_name && <> · {hit.branch_name}</>}
      </p>
      {hit.excerpts.length > 0 && (
        <ul className="mt-3 space-y-2">
          {hit.excerpts.map((excerpt, i) => (
            <li key={i}>
              <button onClick={() => onOpen(excerpt)} className="w-full text-left rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-700 leading-relaxed hover:bg-gray-100 transition-colors">
                …<Excerpt text={excerpt.text} />…
                <span className="flex items-center gap-1.5 mt-1.5 text-xs font-medium text-primary">
                  <FileText size={13} />
                  {excerpt.document_name}{excerpt.page > 0 && `, página ${excerpt.page}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};
