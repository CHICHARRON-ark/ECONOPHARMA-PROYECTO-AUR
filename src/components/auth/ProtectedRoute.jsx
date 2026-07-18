import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import PageLoader from '../ui/PageLoader';
import NotFound from '../../pages/NotFound';

/**
 * Protege rutas: exige sesión (y rol opcional).
 * - fallback="login" → redirige a /login (útil para rutas de cuenta)
 * - fallback="notfound" → muestra 404 (oculta el panel de administración)
 */
export default function ProtectedRoute({ children, roles, fallback = 'login' }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <PageLoader label="Verificando sesión…" />;
  }

  if (!user) {
    if (fallback === 'notfound') {
      return <NotFound />;
    }
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (Array.isArray(roles) && roles.length > 0 && !roles.includes(user.role)) {
    if (fallback === 'notfound') {
      return <NotFound />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
