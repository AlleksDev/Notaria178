import { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import { api } from '../config/axios';
import { apiErrorMessage } from '../utils/apiError';

interface DocumentViewerProps {
  id: string;
  name: string;
  /** Página en la que se abre un PDF. */
  page?: number;
  onClose: () => void;
}

/** Abre un documento a pantalla completa. Los de Word no se ven en el navegador: se descargan. */
export const DocumentViewer = ({ id, name, page, onClose }: DocumentViewerProps) => {
  const [file, setFile] = useState<{ url: string; type: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let url = '';
    const request = new AbortController();
    api
      .get<Blob>(`/documents/download/${encodeURIComponent(id)}`, { responseType: 'blob', signal: request.signal })
      .then(({ data, headers }) => {
        const type = String(headers['content-type'] || data.type || '');
        url = URL.createObjectURL(new Blob([data], { type }));
        setFile({ url, type });
      })
      .catch((err) => {
        if (!request.signal.aborted) setError(apiErrorMessage(err, 'No se pudo abrir el documento.'));
      });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      request.abort();
      document.removeEventListener('keydown', onKey);
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isImage = file?.type.startsWith('image/');
  const isPdf = file?.type.startsWith('application/pdf');

  return (
    <div role="dialog" aria-modal="true" aria-label={name} className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      <div className="flex items-center justify-between gap-4 px-5 py-3 bg-gray-900/80 border-b border-white/10">
        <span className="flex items-center gap-3 min-w-0 text-sm font-medium text-white">
          <FileText size={16} className="flex-shrink-0" />
          <span className="truncate">{name}</span>
          {!!page && <span className="flex-shrink-0 text-white/60">página {page}</span>}
        </span>
        <button onClick={onClose} aria-label="Cerrar" autoFocus className="w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 text-white/80 text-sm">
        {error ? (
          <p role="alert">{error}</p>
        ) : !file ? (
          <p>Abriendo…</p>
        ) : isImage ? (
          <img src={file.url} alt={name} className="max-w-full max-h-full object-contain rounded-lg" />
        ) : isPdf ? (
          <iframe src={`${file.url}#page=${page || 1}`} title={name} className="w-full h-full max-w-6xl rounded-lg border-0 bg-white" />
        ) : (
          <a href={file.url} download={name} className="px-5 py-3 rounded-lg bg-white text-gray-800 font-semibold hover:bg-gray-100">
            Descargar para abrirlo en Word
          </a>
        )}
      </div>
    </div>
  );
};
