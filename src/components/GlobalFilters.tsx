import { ArrowDownUp, Calendar, Globe, UserCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getBranches } from '../features/branches/api/branchesApi';
import type { Branch } from '../features/branches/types';
import { AttendanceModal } from '../features/attendance/components/AttendanceModal';
import { Select } from './Select';
import { TIMEFRAME_OPTIONS } from './timeframes';

interface GlobalFiltersProps {
  timeframe?: string;
  branchId?: string;
  sort?: string;
  onDateChange?: (val: string) => void;
  onLocationChange?: (val: string) => void;
  onSortChange?: (val: string) => void;
  hideBranchFilter?: boolean;
  hideAttendanceButton?: boolean;
}

const STATIC_LOCATION_OPTION = { value: '', label: 'Vista global' };

const SORT_OPTIONS = [
  { value: 'desc', label: 'Más recientes' },
  { value: 'asc', label: 'Más antiguos' },
];

export const GlobalFilters = ({
  timeframe = 'month',
  branchId = '',
  sort = 'desc',
  onDateChange,
  onLocationChange,
  onSortChange,
  hideBranchFilter = false,
  hideAttendanceButton = false
}: GlobalFiltersProps) => {

  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);

  const locationOptions = [
    STATIC_LOCATION_OPTION,
    ...branches.map((b) => ({ value: b.id, label: b.name })),
  ];

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        setIsLoadingBranches(true);
        const res = await getBranches();
        setBranches(res.data || []);
      } catch (err) {
        console.error('Error fetching branches in GlobalFilters:', err);
      } finally {
        setIsLoadingBranches(false);
      }
    };
    fetchBranches();
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        look="filter"
        label="Periodo"
        icon={<Calendar size={16} />}
        options={TIMEFRAME_OPTIONS}
        value={timeframe}
        onChange={(val) => onDateChange?.(val)}
      />
      {!hideBranchFilter && (
        <Select
          look="filter"
          label="Oficina"
          icon={<Globe size={16} />}
          options={locationOptions}
          value={branchId || ''}
          isLoading={isLoadingBranches}
          onChange={(val) => onLocationChange?.(val)}
        />
      )}
      <Select
        look="filter"
        label="Orden"
        icon={<ArrowDownUp size={16} />}
        options={SORT_OPTIONS}
        value={sort}
        onChange={(val) => onSortChange?.(val)}
      />

      {/* Attendance Button */}
      {!hideAttendanceButton && (
        <button
          onClick={() => setIsAttendanceModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors focus:outline-none"
        >
          <UserCheck className="w-4 h-4" />
          <span>Asistencia</span>
        </button>
      )}

      {/* Attendance Modal */}
      <AttendanceModal
        isOpen={isAttendanceModalOpen}
        onClose={() => setIsAttendanceModalOpen(false)}
      />
    </div>
  );
};
