import { Download, Eye, FileText } from 'lucide-react';

interface DocumentRowProps {
  name: string;
  detail: string;
  badge?: string;
  onPreview: () => void;
  onDownload: () => void;
}

export const DocumentRow = ({ name, detail, badge, onPreview, onDownload }: DocumentRowProps) => (
  <li className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3">
    <div className="flex items-center gap-3 min-w-0">
      <FileText size={18} className="text-gray-400 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 truncate">{name}</p>
        <p className="text-xs text-gray-400">{detail}</p>
      </div>
      {badge && (
        <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold flex-shrink-0">
          {badge}
        </span>
      )}
    </div>
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <button
        onClick={onPreview}
        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 transition-colors"
        title="Previsualizar"
        aria-label={`Previsualizar ${name}`}
      >
        <Eye size={16} />
      </button>
      <button
        onClick={onDownload}
        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500 transition-colors"
        title="Descargar"
        aria-label={`Descargar ${name}`}
      >
        <Download size={16} />
      </button>
    </div>
  </li>
);
