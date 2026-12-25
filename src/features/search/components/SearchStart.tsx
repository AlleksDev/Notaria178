import type { ReactNode } from 'react';
import type { SearchWhere } from '../types';

interface SearchStartProps {
  place: SearchWhere;
  onPick: (place: SearchWhere) => void;
}

/** Antes de buscar: las tres maneras de encontrar una escritura, dibujadas con lo que se encuentra ya marcado. */
export const SearchStart = ({ place, onPick }: SearchStartProps) => (
  <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
    <Way place="folio" picked={place} onPick={onPick} title="Por folio" text="Escribe el folio o el número de la escritura.">
      <span className="flex justify-end">
        <mark className="px-1.5 text-xl font-bold leading-7 tabular-nums">154</mark>
      </span>
      <Lines widths={['100%', '94%', '98%', '88%', '96%', '70%']} />
    </Way>

    <Way place="names" picked={place} onPick={onPick} title="Por persona" text="Sin acentos y en el orden que recuerdes.">
      <span className="flex flex-col gap-2.5 text-[13px] leading-5 text-gray-400 whitespace-nowrap">
        <span>Gálvez Ruiz, Ana</span>
        <span className="font-semibold text-gray-800"><mark>García López</mark>, María</span>
        <span>Gómez Cruz, Pedro</span>
        <span>Gutiérrez Ley, Luis</span>
        <span>Guzmán Mota, Elena</span>
      </span>
    </Way>

    <Way place="text" picked={place} onPick={onPick} title="Por lo que dice" text="Lee los PDF, también los escaneados.">
      <Lines widths={['100%', '92%']} />
      <span className="block my-2.5 text-[13px] leading-5 text-gray-500">
        …se constituye <mark className="font-semibold text-gray-800">servidumbre de paso</mark> a favor de…
      </span>
      <Lines widths={['96%', '100%', '64%']} />
    </Way>
  </div>
);

interface WayProps {
  place: SearchWhere;
  picked: SearchWhere;
  onPick: (place: SearchWhere) => void;
  title: string;
  text: string;
  children: ReactNode;
}

const Way = ({ place, picked, onPick, title, text, children }: WayProps) => {
  const isPicked = place === picked;
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      onClick={() => onPick(isPicked ? 'all' : place)}
      className={`way group flex lg:flex-col text-left bg-white rounded-xl border overflow-hidden transition-colors ${isPicked ? 'border-primary' : 'border-gray-200 hover:border-gray-300'}`}
    >
      <span aria-hidden className="way-desk">
        <span className="way-sheet">{children}</span>
      </span>
      <span className="flex flex-col justify-center px-5 py-4 lg:px-6 lg:py-5">
        <span className={`text-base font-bold ${isPicked ? 'text-primary' : 'text-gray-800 group-hover:text-primary'}`}>{title}</span>
        <span className="mt-0.5 text-sm text-gray-500">{text}</span>
      </span>
    </button>
  );
};

const Lines = ({ widths }: { widths: string[] }) => (
  <span className="block space-y-2.5 pt-1">
    {widths.map((width, i) => <span key={i} className="block h-1.5 rounded-full bg-gray-200" style={{ width }} />)}
  </span>
);
