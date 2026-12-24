import type { BranchInfo } from '../types';
import { Building2, MapPin } from 'lucide-react';

interface OfficeInfoCardProps {
  branch: BranchInfo | null;
}

export const OfficeInfoCard = ({ branch }: OfficeInfoCardProps) => {
  const hasBranch = branch && branch.name !== 'Oficina no asignada';

  return (
    <div className="flex flex-col gap-4">
      {/* Office icon */}
      <div
        className={`rounded-xl overflow-hidden border-4 ${
          hasBranch ? 'border-primary' : 'border-gray-200'
        }`}
      >
        <div className="flex h-52 w-full items-center justify-center bg-gray-50">
          <Building2 className="h-16 w-16 text-gray-300" />
        </div>
      </div>

      {/* Address Card or Empty State */}
      {hasBranch ? (
        <div className="rounded-lg border border-gray-200 p-4">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-gray-700 text-sm">
                Dirección de la oficina
              </h4>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                Dirección: {branch.address || 'Sin dirección registrada'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-6 bg-gray-50 rounded-lg border border-dashed border-gray-200">
          <MapPin className="w-8 h-8 text-gray-400 mb-2" />
          <h3 className="font-medium text-gray-600">Sin Oficina asignada</h3>
          <p className="text-sm text-gray-400 mt-1">
            Contacta a un administrador para que te asigne a una oficina y
            horario de trabajo.
          </p>
        </div>
      )}
    </div>
  );
};
