import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { usePermissions } from '../hooks/usePermissions';

/** Sin sesión, manda a la pantalla de acceso. */
export const RequireSession = () => {
  const token = useAuthStore((s) => s.token);
  return token ? <Outlet /> : <Navigate to="/login" replace />;
};

/** Pantallas de administración: los demás roles vuelven al inicio. */
export const RequireAdmin = () => {
  const { isAdmin } = usePermissions();
  return isAdmin ? <Outlet /> : <Navigate to="/home" replace />;
};
