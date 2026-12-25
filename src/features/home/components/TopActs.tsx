import type { TopAct } from '../types';

interface TopActsProps {
  data: TopAct[] | null;
  isLoading: boolean;
  error: Error | null;
}

export const TopActs = ({ data, isLoading, error }: TopActsProps) => {
  const maxCount = data && data.length > 0 ? Math.max(...data.map(d => d.count), 1) : 1;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col flex-1 w-full">
      <h2 className="text-sm font-bold text-gray-800 mb-6">Ranking de Actos</h2>

      {isLoading ? (
        <div className="space-y-4 flex-1">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="space-y-2 animate-pulse">
              <div className="w-2/5 h-3.5 bg-gray-200 rounded"></div>
              <div className="h-2 bg-gray-100 rounded-full"></div>
            </div>
          ))}
        </div>
      ) : error ? (
         <div className="flex-1 flex items-center justify-center text-red-500">
          <p>Error: {error.message}</p>
        </div>
      ) : data && data.length > 0 ? (
        <div className="space-y-4 flex-1">
          {data.map((act) => (
            <div key={act.act_id}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-medium text-gray-700">{act.name}</span>
                <span className="font-bold tabular-nums text-gray-800">{act.count}</span>
              </div>
              <div className="mt-1.5 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${(act.count / maxCount) * 100}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          No hay datos de actos.
        </div>
      )}
    </div>
  );
};
