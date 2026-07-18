import { useEffect } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const PANEL_HOME = '/inventario/todo';

/**
 * Con sesión activa:
 * - Si las flechas llevan al menú público, se vuelve al panel (replace).
 * - Se refuerza el historial para no quedarse fuera del inventario.
 */
export default function LoggedInPanelGuard() {
  const { user, ready } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready || !user) return undefined;

    function keepInPanel() {
      const hash = window.location.hash || '';
      const path = hash.replace(/^#/, '') || '/';
      if (!path.startsWith('/inventario')) {
        navigate(PANEL_HOME, { replace: true });
      }
    }

    window.addEventListener('popstate', keepInPanel);
    return () => window.removeEventListener('popstate', keepInPanel);
  }, [ready, user, navigate]);

  if (!ready || !user) return null;

  const inInventory = location.pathname.startsWith('/inventario');
  if (inInventory) return null;

  return <Navigate to={PANEL_HOME} replace />;
}
