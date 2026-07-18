import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useInventory } from '../../hooks/useInventory';
import PageLoader from '../ui/PageLoader';
import CategoryIcon from './CategoryIcon';
import LogoutConfirmModal from './LogoutConfirmModal';
import logo from '../../assets/logo 2.png';
import { BRAND } from '../../constants/brand';
import { getSuspendedProducts } from '../../services/inventoryService';

const PRIMARY_ORDER = ['generico', 'patente', 'mostrador'];
const MOBILE_MQ = '(max-width: 900px)';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_MQ).matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

export default function InventoryLayout() {
  const { user, logout } = useAuth();
  const { categories, products, ready } = useInventory();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? !window.matchMedia(MOBILE_MQ).matches : true,
  );
  const [logoutOpen, setLogoutOpen] = useState(false);

  const { primaryCats, todoCat, customCats } = useMemo(() => {
    const byId = Object.fromEntries(categories.map((c) => [c.id, c]));
    return {
      primaryCats: PRIMARY_ORDER.map((id) => byId[id]).filter(Boolean),
      todoCat: byId.todo || null,
      customCats: categories.filter(
        (c) => !PRIMARY_ORDER.includes(c.id) && c.id !== 'todo' && !c.virtual,
      ),
    };
  }, [categories]);

  const suspendedCount = getSuspendedProducts(products).length;

  // Mantener menú abierto en desktop y cerrado al cambiar a móvil / de ruta.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync UI with viewport mode
    setSidebarOpen(!isMobile);
  }, [isMobile]);

  useEffect(() => {
    if (!isMobile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close drawer after navigation
    setSidebarOpen(false);
  }, [location.pathname, isMobile]);

  useEffect(() => {
    if (!isMobile || !sidebarOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobile, sidebarOpen]);

  useEffect(() => {
    if (!isMobile || !sidebarOpen) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') setSidebarOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobile, sidebarOpen]);

  if (!ready) {
    return <PageLoader label="Cargando inventario…" />;
  }

  function confirmLogout() {
    logout();
    setLogoutOpen(false);
    navigate('/login', { replace: true, state: { loggedOut: true } });
  }

  function linkClass({ isActive }) {
    return `inv-sidebar__link${isActive ? ' inv-sidebar__link--active' : ''}`;
  }

  const shellClass = [
    'inv-shell',
    sidebarOpen ? 'inv-shell--sidebar-open' : 'inv-shell--collapsed-sidebar',
    isMobile ? 'inv-shell--mobile' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      {isMobile && sidebarOpen ? (
        <button
          type="button"
          className="inv-sidebar__backdrop"
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside className="inv-sidebar" aria-label="Inventario" id="inv-sidebar">
        <div className="inv-sidebar__profile">
          {isMobile ? (
            <button
              type="button"
              className="inv-sidebar__close"
              aria-label="Cerrar menú"
              onClick={() => setSidebarOpen(false)}
            >
              ✕
            </button>
          ) : null}
          <img src={logo} alt="" className="inv-sidebar__avatar" />
          <p className="inv-sidebar__name">{user?.name || 'Administrador'}</p>
          <p className="inv-sidebar__role">{user?.username || user?.role}</p>
        </div>

        <nav className="inv-sidebar__nav">
          {todoCat ? (
            <NavLink to={`/inventario/${todoCat.slug}`} className={linkClass} end>
              <CategoryIcon icon={todoCat.icon} className="inv-sidebar__icon" />
              <span>{todoCat.name}</span>
            </NavLink>
          ) : null}

          <NavLink to="/inventario/modificar" className={linkClass}>
            Modificar
          </NavLink>

          {primaryCats.map((cat) => (
            <NavLink key={cat.id} to={`/inventario/${cat.slug}`} className={linkClass}>
              <CategoryIcon icon={cat.icon} className="inv-sidebar__icon" />
              <span>{cat.name}</span>
            </NavLink>
          ))}

          <NavLink to="/inventario/suspendidos" className={linkClass}>
            Suspendidos
            {suspendedCount > 0 ? (
              <span className="inv-sidebar__count">{suspendedCount}</span>
            ) : null}
          </NavLink>

          {customCats.map((cat) => (
            <NavLink key={cat.id} to={`/inventario/${cat.slug}`} className={linkClass}>
              <CategoryIcon icon={cat.icon} className="inv-sidebar__icon" />
              <span>{cat.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="inv-sidebar__footer">
          <p className="inv-sidebar__brand">{BRAND.shortName}</p>
          <button
            type="button"
            className="inv-sidebar__logout"
            onClick={() => setLogoutOpen(true)}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="inv-main">
        <header className="inv-topbar">
          <button
            type="button"
            className="inv-topbar__toggle"
            aria-label={sidebarOpen ? 'Ocultar menú' : 'Mostrar menú'}
            aria-expanded={sidebarOpen}
            aria-controls="inv-sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            {isMobile ? (sidebarOpen ? '✕' : '☰') : '⇄'}
          </button>
          <p className="inv-topbar__title">{BRAND.shortName}</p>
        </header>
        <div className="inv-content">
          <Outlet />
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={confirmLogout}
      />
    </div>
  );
}
