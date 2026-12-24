import { useState, useEffect } from 'react';
import { X, Loader2, Clock, Eye, EyeOff, ChevronDown } from 'lucide-react';
import { isAxiosError } from 'axios';
import { updateUser } from '../api/usersApi';
import type { Proyectista, UpdateProyectistaRequest } from '../types';
import { usePermissions } from '../../../hooks/usePermissions';

interface EditUserModalProps {
  isOpen: boolean;
  user: Proyectista | null;
  currentUserEmail?: string;
  onClose: () => void;
  onSuccess: () => void;
}

const ROLE_OPTIONS = [
  { value: 'DRAFTER', label: 'Proyectista' },
  { value: 'DATA_ENTRY', label: 'Capturista' },
  { value: 'LOCAL_ADMIN', label: 'Administrador Local' },
];

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'INACTIVE', label: 'Inactivo' },
];

const parseISOToTimeInput = (raw?: string): string => {
  if (!raw) return '';
  if (raw.includes('T')) {
    const date = new Date(raw);
    if (!isNaN(date.getTime())) {
      const h = String(date.getUTCHours()).padStart(2, '0');
      const m = String(date.getUTCMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
  } else {
    const parts = raw.split(':');
    if (parts.length >= 2) {
      const h = parts[0].padStart(2, '0');
      const m = parts[1].padStart(2, '0');
      return `${h}:${m}`;
    }
  }
  return raw;
};

export const EditUserModal = ({
  isOpen,
  user,
  currentUserEmail,
  onClose,
  onSuccess,
}: EditUserModalProps) => {
  // Detect if editing own account
  const isEditingSelf = !!(currentUserEmail && user && user.email === currentUserEmail);
  // Solo el notario puede nombrar administradores locales.
  const { isSuperAdmin } = usePermissions();
  const roleOptions = ROLE_OPTIONS.filter(
    (opt) => isSuperAdmin || opt.value !== 'LOCAL_ADMIN' || user?.role === 'LOCAL_ADMIN'
  );
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: '',
    status: '',
    phone: '',
    start_time: '',
    end_time: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name,
        email: user.email,
        password: '',
        role: user.role,
        status: user.status,
        phone: '',
        start_time: parseISOToTimeInput(user.start_time),
        end_time: parseISOToTimeInput(user.end_time),
      });
      setConfirmPassword('');
      setErrors({});
      setApiError('');
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [user]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.full_name.trim()) {
      newErrors.full_name = 'Este campo es obligatorio';
    }

    if (!form.email.trim()) {
      newErrors.email = 'Este campo es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Correo inválido';
    }

    if (form.password) {
      if (form.password.length < 8) {
        newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
      } else if (form.password !== confirmPassword) {
        newErrors.confirmPassword = 'Las contraseñas no coinciden';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setApiError('');

    if (!validate()) return;

    setIsLoading(true);
    try {
      const payload: UpdateProyectistaRequest = {};

      if (form.full_name.trim() !== user.full_name) {
        payload.full_name = form.full_name.trim();
      }
      if (form.email.trim() !== user.email) {
        payload.email = form.email.trim();
      }
      if (form.password) {
        payload.password = form.password;
      }
      if (form.role !== user.role) {
        payload.role = form.role;
      }
      if (form.status !== user.status) {
        payload.status = form.status;
      }
      if (form.phone.trim()) {
        payload.phone = form.phone.trim();
      }

      const formatTime = (timeStr: string) => {
        if (!timeStr) return timeStr;
        if (/^\d{2}:\d{2}$/.test(timeStr)) return `${timeStr}:00`;
        return timeStr;
      };

      if (form.start_time) {
        payload.start_time = formatTime(form.start_time);
      }
      if (form.end_time) {
        payload.end_time = formatTime(form.end_time);
      }

      if (Object.keys(payload).length === 0) {
        onClose();
        return;
      }

      await updateUser(user.id, payload);
      onSuccess();
    } catch (err) {
      if (isAxiosError(err)) {
        setApiError(
          err.response?.data?.error || 'Error al actualizar el proyectista'
        );
      } else {
        setApiError('Ocurrió un error inesperado');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) {
      setErrors((e) => {
        const copy = { ...e };
        delete copy[field];
        return copy;
      });
    }
  };

  if (!isOpen || !user) return null;

  const inputBase =
    'w-full border-b bg-transparent py-2.5 text-sm text-gray-700 placeholder-gray-400 focus:outline-none transition-colors';
  const inputOk = 'border-gray-300 focus:border-primary';
  const inputErr = 'border-red-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xl mx-4 max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="px-8 pt-8 pb-0">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800">
              Editar{' '}
              <span className="italic text-primary">Proyectista</span>
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X size={20} className="text-gray-400" />
            </button>
          </div>
          <div className="w-12 h-1 bg-primary mt-3" />
        </div>

        <form onSubmit={handleSubmit} className="px-8 pb-8 pt-5">
          <div className="h-px bg-gray-200 mb-5" />

          <p className="text-sm text-gray-500 mb-1">
            Modifica la información del proyectista según sea necesario.
          </p>
          <p className="text-xs text-gray-400 mb-6">
            Los campos con asterisco <span className="text-red-500 font-bold">*</span>{' '}
            son obligatorios.
          </p>

          {apiError && (
            <div className="p-3 mb-5 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
              {apiError}
            </div>
          )}

          {/* NOMBRE COMPLETO */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
              Nombre completo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => updateField('full_name', e.target.value)}
              className={`${inputBase} ${errors.full_name ? inputErr : inputOk}`}
              placeholder="Ej. Maria del Rosario Lopez Hernandez"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs text-red-500">{errors.full_name}</p>
            )}
          </div>

          {/* CORREO + TELÉFONO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Correo electrónico <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className={`${inputBase} ${errors.email ? inputErr : inputOk}`}
                placeholder="ejemplo@gmail.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-500">{errors.email}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Teléfono
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className={`${inputBase} ${inputOk}`}
                placeholder="Ej. 961 000 0000"
              />
            </div>
          </div>

          {/* ROL + ESTADO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Rol
              </label>
              <div className="relative">
                <select
                  value={form.role}
                  onChange={(e) => updateField('role', e.target.value)}
                  disabled={isEditingSelf}
                  className={`${inputBase} ${inputOk} appearance-none pr-8 ${isEditingSelf ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  {roleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-0 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              {isEditingSelf && (
                <p className="mt-1 text-xs text-gray-400">No puedes cambiar tu propio rol</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Estado
              </label>
              <div className="relative">
                <select
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  disabled={isEditingSelf}
                  className={`${inputBase} ${inputOk} appearance-none pr-8 ${isEditingSelf ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-0 top-3 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              {isEditingSelf && (
                <p className="mt-1 text-xs text-gray-400">No puedes cambiar tu propio estado</p>
              )}
            </div>
          </div>

          {/* HORA ENTRADA + HORA SALIDA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Hora de entrada
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => updateField('start_time', e.target.value)}
                  className={`${inputBase} ${inputOk} pr-8`}
                />
                <Clock className="absolute right-0 top-2.5 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Hora de salida
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => updateField('end_time', e.target.value)}
                  className={`${inputBase} ${inputOk} pr-8`}
                />
                <Clock className="absolute right-0 top-2.5 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Divider before passwords */}
          <div className="h-px bg-gray-200 my-5" />

          {/* CONTRASEÑA */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
              Nueva contraseña{' '}
              <span className="text-gray-400 font-normal normal-case tracking-normal">
                (dejar vacío para no cambiar)
              </span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                className={`${inputBase} pr-8 ${errors.password ? inputErr : inputOk}`}
                placeholder="Mínimo 8 caracteres"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-0 top-2 text-gray-400 hover:text-gray-600 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-500">{errors.password}</p>
            )}
          </div>

          {/* CONFIRMAR CONTRASEÑA - only show if password has content */}
          {form.password.length > 0 && (
            <div className="mb-6">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Confirmar contraseña
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.confirmPassword;
                        return copy;
                      });
                    }
                  }}
                  className={`${inputBase} pr-8 ${errors.confirmPassword ? inputErr : inputOk}`}
                  placeholder="Repite la contraseña"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  className="absolute right-0 top-2 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-sm font-bold uppercase tracking-wider text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider text-white rounded-lg transition-colors ${
                isLoading
                  ? 'bg-primary/60 cursor-wait'
                  : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Guardando...
                </span>
              ) : (
                'Guardar cambios'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
