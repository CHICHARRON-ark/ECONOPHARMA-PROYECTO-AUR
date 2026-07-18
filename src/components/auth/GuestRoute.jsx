import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import PageLoader from '../ui/PageLoader';

/** Rutas solo para invitados (ej. login). Si ya hay sesión, manda a cuenta. */
export default function GuestRoute({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <PageLoader label="Cargando…" />;
  }

  if (user) {
    const dest = location.state?.from || '/inventario/todo';
    return <Navigate to={dest} replace />;
  }

  return children;
}
