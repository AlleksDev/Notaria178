import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  /** Primera parte del título; `word` va resaltada, como en el resto de la app. */
  title: string;
  word: string;
  onClose: () => void;
  size?: 'md' | 'lg' | 'xl';
  children: ReactNode;
}

const WIDTHS = { md: 'max-w-md', lg: 'max-w-xl', xl: 'max-w-2xl' };

/** Ventana con el estilo de la app. Se cierra con Esc y devuelve el foco al salir. */
export const Modal = ({ title, word, onClose, size = 'lg', children }: ModalProps) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (!panelRef.current?.contains(previous)) panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative bg-white rounded-2xl shadow-xl w-full ${WIDTHS[size]} max-h-[90vh] overflow-y-auto custom-scrollbar outline-none`}
      >
        <div className="px-6 sm:px-8 pt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 id={titleId} className="text-2xl font-bold text-gray-800">
              {title} <span className="italic text-primary">{word}</span>
            </h2>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} className="text-gray-400" />
            </button>
          </div>
          <div className="flex items-center gap-1 mt-3">
            <div className="w-12 h-1 bg-primary rounded-full" />
            <div className="flex-1 h-1 bg-gray-200 rounded-full" />
          </div>
        </div>
        <div className="px-6 sm:px-8 pb-8 pt-5">{children}</div>
      </div>
    </div>
  );
};

interface ModalButtonsProps {
  onCancel: () => void;
  cancelLabel?: string;
  submitLabel: string;
  busyLabel?: string;
  isBusy?: boolean;
  disabled?: boolean;
}

/** Los dos botones de abajo. El principal envía el formulario que los contiene. */
export const ModalButtons = ({
  onCancel,
  cancelLabel = 'Cancelar',
  submitLabel,
  busyLabel = 'Guardando…',
  isBusy = false,
  disabled = false,
}: ModalButtonsProps) => (
  <div className="flex gap-4 mt-7">
    <button
      type="button"
      onClick={onCancel}
      disabled={isBusy}
      className="flex-1 py-3 text-sm font-bold uppercase tracking-wider text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
    >
      {cancelLabel}
    </button>
    <button
      type="submit"
      disabled={isBusy || disabled}
      className="flex-1 py-3 text-sm font-bold uppercase tracking-wider text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isBusy ? busyLabel : submitLabel}
    </button>
  </div>
);

export const ErrorNote = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="p-3 mb-5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
      {children}
    </p>
  ) : null;
