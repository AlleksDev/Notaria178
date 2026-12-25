import { useState, useCallback } from 'react';
import {
  Plus,
  Filter,
} from 'lucide-react';
import { GlobalSearch } from '../../../components/GlobalSearch';
import { GlobalFilters } from '../../../components/GlobalFilters';
import { Pagination } from '../../../components/Pagination';
import { Select } from '../../../components/Select';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { KpiCards } from '../../../components/KpiCards';
import { UsersTable } from '../components/UsersTable';
import { CreateUserModal } from '../components/CreateUserModal';
import { EditUserModal } from '../components/EditUserModal';
import { useUsers } from '../hooks/useUsers';
import { useUserStats } from '../hooks/useUserStats';
import { useAuthStore } from '../../../store/authStore';
import { updateUser } from '../api/usersApi';
import { timeframeToDateRange } from '../../../utils/dateUtils';
import { usePermissions } from '../../../hooks/usePermissions';
import { RestrictedButton } from '../../../components/RestrictedButton';
import type { Proyectista } from '../types';

const ITEMS_PER_PAGE = 6;

const ROLE_FILTER_OPTIONS = [
  { value: '', label: 'Todos los roles' },
  { value: 'DRAFTER', label: 'Proyectista' },
  { value: 'DATA_ENTRY', label: 'Capturista' },
  { value: 'LOCAL_ADMIN', label: 'Admin Local' },
];

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Cualquier estado' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
];

export const ProyectistasPage = () => {
  const { canManageUsers } = usePermissions();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [branchId, setBranchId] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [timeframe, setTimeframe] = useState('month');
  const [sort, setSort] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Proyectista | null>(null);

  // Stats
  const {
    stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
  } = useUserStats(branchId || undefined);

  // Paginated user list
  const dateRange = timeframeToDateRange(timeframe);
  const {
    data: users,
    total,
    isLoading,
    error,
    refetch,
  } = useUsers({
    search: searchTerm || undefined,
    status: statusFilter || undefined,
    role: roleFilter || undefined,
    branch_id: branchId || undefined,
    start_date: dateRange.start_date,
    end_date: dateRange.end_date,
    sort: sort,
    limit: ITEMS_PER_PAGE,
    offset: (currentPage - 1) * ITEMS_PER_PAGE,
  });

  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
    setCurrentPage(1);
  }, []);

  const handleBranchChange = useCallback((val: string) => {
    setBranchId(val);
    setCurrentPage(1);
  }, []);

  const handleTimeframeChange = useCallback((val: string) => {
    setTimeframe(val);
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((val: string) => {
    setSort(val);
    setCurrentPage(1);
  }, []);

  const handleStatusTab = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const refreshAll = () => {
    refetch();
    refetchStats();
  };

  const handleCreateSuccess = () => {
    setIsCreateModalOpen(false);
    refreshAll();
  };

  const handleEditSuccess = () => {
    setEditingUser(null);
    refreshAll();
  };

  const handleEdit = (user: Proyectista) => {
    setEditingUser(user);
  };

  const currentUser = useAuthStore((s) => s.user);
  const [deactivatingUser, setDeactivatingUser] = useState<Proyectista | null>(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const handleDeactivate = (user: Proyectista) => {
    setDeactivatingUser(user);
  };

  const confirmDeactivate = async () => {
    if (!deactivatingUser) return;
    setIsDeactivating(true);
    try {
      await updateUser(deactivatingUser.id, { status: 'INACTIVE' });
      setDeactivatingUser(null);
      refreshAll();
    } catch {
      setDeactivatingUser(null);
    } finally {
      setIsDeactivating(false);
    }
  };

  const pages = Math.ceil(total / ITEMS_PER_PAGE);
  // Si la página en la que se estaba deja de existir, se pasa a la última que sí hay.
  if (!isLoading && pages > 0 && currentPage > pages) setCurrentPage(pages);

  return (
    <div className="flex flex-col gap-6 w-full max-w-full pb-8">
      {/* Search and global filters */}
      <div className="flex flex-wrap justify-between gap-4 items-center w-full">
        <div className="flex-1 min-w-full sm:min-w-72 max-w-[500px]">
          <GlobalSearch
            placeholder="Buscar proyectista..."
            onSearch={handleSearch}
          />
        </div>
        <div>
          <GlobalFilters
            branchId={branchId}
            timeframe={timeframe}
            sort={sort}
            onLocationChange={handleBranchChange}
            onDateChange={handleTimeframeChange}
            onSortChange={handleSortChange}
          />
        </div>
      </div>

      {/* Title */}
      <div className="flex items-center justify-between pb-2 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-600">Proyectistas</h1>
      </div>

      {/* Tabs, filter, and add button */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg overflow-hidden border border-gray-200">
          <button
            onClick={() => handleStatusTab('')}
            className={`px-6 py-2.5 text-sm font-medium transition-colors ${
              statusFilter === '' || statusFilter === undefined
                ? 'bg-[#3d3d3d] text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Todos los proyectistas
          </button>
          <button
            onClick={() => handleStatusTab('ACTIVE')}
            className={`px-6 py-2.5 text-sm font-medium transition-colors border-l border-gray-200 ${
              statusFilter === 'ACTIVE'
                ? 'bg-[#3d3d3d] text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            Proyectistas activos
          </button>
        </div>

        <Select
          look="filter"
          label="Rol"
          icon={<Filter size={16} />}
          options={ROLE_FILTER_OPTIONS}
          value={roleFilter}
          onChange={(val) => {
            setRoleFilter(val);
            setCurrentPage(1);
          }}
        />
        <Select look="filter" label="Estado" options={STATUS_FILTER_OPTIONS} value={statusFilter} onChange={handleStatusTab} />

        <div className="ml-auto">
          <RestrictedButton
            restricted={!canManageUsers}
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition-colors"
          >
            <Plus size={16} />
            Agregar proyectista
          </RestrictedButton>
        </div>
      </div>

      {/* Stats cards */}
      <KpiCards
        total={stats.total}
        active={stats.active}
        inactive={stats.inactive}
        isLoading={isStatsLoading}
      />

      {/* Users table */}
      <UsersTable
        users={users}
        isLoading={isLoading}
        error={error}
        currentUserEmail={currentUser?.email}
        canManageUsers={canManageUsers}
        onEdit={handleEdit}
        onDeactivate={handleDeactivate}
      />

      <Pagination page={currentPage} pages={pages} onChange={setCurrentPage} disabled={isLoading} />

      {/* Create modal */}
      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />

      {/* Edit modal */}
      <EditUserModal
        isOpen={editingUser !== null}
        user={editingUser}
        currentUserEmail={currentUser?.email}
        onClose={() => setEditingUser(null)}
        onSuccess={handleEditSuccess}
      />

      {/* Confirm deactivate modal */}
      <ConfirmModal
        isOpen={deactivatingUser !== null}
        title="Cambiar estado del usuario"
        message={`¿Está seguro que desea cambiar el status del usuario ${deactivatingUser?.full_name ?? ''} a inactivo?`}
        confirmLabel="Sí, desactivar"
        cancelLabel="Cancelar"
        variant="danger"
        isLoading={isDeactivating}
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivatingUser(null)}
      />
    </div>
  );
};
