import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Search } from 'lucide-react';
import { plain } from '../utils/text';

export interface SelectOption {
  value: string;
  label: string;
  /** Dato secundario, a la derecha. */
  hint?: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Para enlazarlo con su `<label htmlFor>`. Si no lleva, usa `label`. */
  id?: string;
  label?: string;
  placeholder?: string;
  /** `field` es el renglón de los formularios; `filter`, el botón de las barras de arriba. */
  look?: 'field' | 'filter';
  icon?: ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  isLoading?: boolean;
}

/** A partir de cuántas opciones conviene poder escribir para encontrarla. */
const SEARCHABLE_FROM = 8;
const MARGIN = 8;
const MAX_HEIGHT = 320;

/** El menú de opciones de toda la app. Se abre encima de todo, así que las ventanas no lo cortan. */
export const Select = ({
  options,
  value,
  onChange,
  id,
  label,
  placeholder = 'Selecciona una opción',
  look = 'field',
  icon,
  disabled = false,
  invalid = false,
  isLoading = false,
}: SelectProps) => {
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);

  const isSearchable = options.length > SEARCHABLE_FROM;
  const chosen = options.find((o) => o.value === value);
  const words = plain(search).split(/\s+/).filter(Boolean);
  const shown = words.length ? options.filter((o) => words.every((w) => plain(`${o.label} ${o.hint ?? ''}`).includes(w))) : options;

  const open = (text = '') => {
    setSearch(isSearchable ? text : '');
    setActive(text ? 0 : Math.max(0, options.findIndex((o) => o.value === value)));
    setIsOpen(true);
  };
  const close = (returnsFocus = true) => {
    setIsOpen(false);
    if (returnsFocus) buttonRef.current?.focus();
  };
  const choose = (option?: SelectOption) => {
    if (!option) return;
    close();
    if (option.value !== value) onChange(option.value);
  };

  // Debajo del botón; si no cabe, encima.
  const place = useCallback(() => {
    const button = buttonRef.current?.getBoundingClientRect();
    const menu = menuRef.current;
    if (!button || !menu) return;
    const below = window.innerHeight - button.bottom - MARGIN * 2;
    const above = button.top - MARGIN * 2;
    menu.style.minWidth = `${Math.max(button.width, look === 'filter' ? 192 : 0)}px`;
    menu.style.maxHeight = 'none';
    const goesUp = below < Math.min(menu.offsetHeight, MAX_HEIGHT) && above > below;
    menu.style.maxHeight = `${Math.min(MAX_HEIGHT, goesUp ? above : below)}px`;
    const fits = button.left + menu.offsetWidth <= document.documentElement.clientWidth - MARGIN;
    menu.style.left = `${Math.max(MARGIN, fits ? button.left : button.right - menu.offsetWidth)}px`;
    menu.style.top = `${goesUp ? button.top - menu.offsetHeight - MARGIN / 2 : button.bottom + MARGIN / 2}px`;
  }, [look]);

  useLayoutEffect(() => {
    if (isOpen) place();
  }, [isOpen, shown.length, isLoading, place]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    searchRef.current?.focus({ preventScroll: true });
    menuRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onPress = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!buttonRef.current?.contains(target) && !menuRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPress);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', onPress);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [isOpen, place]);

  const move = (to: number) => {
    const next = Math.max(0, Math.min(shown.length - 1, to));
    setActive(next);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const isLetter = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp'].includes(e.key) || isLetter) {
        e.preventDefault();
        open(isLetter ? e.key : '');
      }
      return;
    }
    const inSearch = e.target === searchRef.current;
    const steps: Record<string, number> = { ArrowDown: active + 1, ArrowUp: active - 1, ...(!inSearch && { Home: 0, End: shown.length - 1 }) };
    if (e.key in steps) {
      e.preventDefault();
      move(steps[e.key]);
    } else if (e.key === 'Enter' || (e.key === ' ' && !inSearch)) {
      e.preventDefault();
      choose(shown[active]);
    } else if (e.key === 'Escape') {
      // Solo cierra el menú, no la ventana donde está.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      close();
    } else if (isLetter && !inSearch) {
      const isNew = e.timeStamp - typed.current.at > 700;
      typed.current = { text: (isNew ? '' : typed.current.text) + plain(e.key), at: e.timeStamp };
      const found = shown.findIndex((o) => plain(o.label).startsWith(typed.current.text));
      if (found >= 0) move(found);
    }
  };

  const looks = {
    field: `w-full py-2.5 border-b text-gray-700 ${invalid ? 'border-red-500' : isOpen ? 'border-primary' : 'border-gray-300 focus-visible:border-primary'}`,
    filter: `px-4 py-2 rounded-lg border bg-white font-medium text-primary whitespace-nowrap hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/20 ${isOpen ? 'border-primary' : 'border-primary/30'}`,
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        id={id}
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen && !isSearchable && shown[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={onKeyDown}
        className={`flex items-center gap-2 text-left text-sm transition-colors focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${looks[look]}`}
      >
        {icon}
        <span className={`flex-1 min-w-0 truncate ${chosen ? '' : 'text-gray-400'}`}>{chosen?.label ?? placeholder}</span>
        {isLoading && look === 'field' ? (
          <Loader2 size={16} className="flex-none animate-spin text-gray-400" />
        ) : (
          <ChevronDown size={16} className={`flex-none transition-transform duration-200 ${look === 'field' ? 'text-gray-400' : 'ml-1 opacity-70'} ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            onKeyDown={onKeyDown}
            className="menu fixed z-[70] flex flex-col max-w-[calc(100vw-16px)] bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden"
          >
            {isSearchable && (
              <div className="relative flex-none border-b border-gray-100">
                <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setActive(0);
                  }}
                  role="combobox"
                  aria-label={`Buscar${label ? ` ${label.toLowerCase()}` : ''}`}
                  aria-expanded
                  aria-controls={listId}
                  aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
                  placeholder="Escribe para buscar"
                  className="w-full py-3 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 focus:outline-none"
                />
              </div>
            )}
            <ul id={listId} role="listbox" aria-label={label} className="flex-1 min-h-0 py-1 overflow-y-auto custom-scrollbar">
              {isLoading ? (
                <li role="presentation" className="flex justify-center p-3 text-gray-400"><Loader2 size={20} className="animate-spin" /></li>
              ) : shown.length === 0 ? (
                <li role="presentation" className="px-4 py-3 text-sm text-gray-500">{search ? 'Ninguna coincide.' : 'No hay opciones.'}</li>
              ) : (
                shown.map((option, i) => {
                  const isChosen = option.value === value;
                  return (
                    <li
                      key={option.value}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={isChosen}
                      // Sin esto el botón pierde el foco antes de elegir.
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => choose(option)}
                      className={`flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer ${
                        isChosen ? `font-bold text-primary ${i === active ? 'bg-primary/10' : 'bg-primary/5'}` : `font-medium text-gray-700 ${i === active ? 'bg-gray-100' : ''}`
                      }`}
                    >
                      <span className="flex-1 min-w-0 truncate">{option.label}</span>
                      {option.hint && <span className="text-xs font-normal tabular-nums text-gray-500 whitespace-nowrap">{option.hint}</span>}
                      <Check size={15} aria-hidden className={`flex-none ${isChosen ? '' : 'invisible'}`} />
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
};
