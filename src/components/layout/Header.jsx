import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { BRAND } from '../../constants/brand';
import { useAuth } from '../../hooks/useAuth';
import logo from '../../assets/logo 2.png';

const MENU_MQ = '(max-width: 1024px)';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const mq = window.matchMedia(MENU_MQ);
    const onChange = () => {
      if (!mq.matches) setMenuOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogoClick = () => {
    closeMenu();
    if (location.pathname !== '/') {
      navigate('/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navClass = ({ isActive }) => (isActive ? 'nav__link nav__link--active' : 'nav__link');

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__logo" onClick={handleLogoClick}>
          <img src={logo} alt={BRAND.name} className="header__logo-img" />
        </Link>

        <div className={`header__menu ${menuOpen ? 'header__menu--open' : ''}`}>
          <nav className="header__nav" aria-label="Principal">
            <NavLink to="/" className={navClass} end onClick={closeMenu}>
              Inicio
            </NavLink>
            <NavLink to="/servicios" className={navClass} onClick={closeMenu}>
              Servicios
            </NavLink>
            <NavLink to="/nosotros" className={navClass} onClick={closeMenu}>
              Nosotros
            </NavLink>
            <NavLink to="/faq" className={navClass} onClick={closeMenu}>
              FAQ
            </NavLink>
            <NavLink
              to={user ? '/inventario/todo' : '/login'}
              className={navClass}
              onClick={closeMenu}
            >
              {user ? `Usuario · ${user.name.split(' ')[0]}` : 'Usuario'}
            </NavLink>
          </nav>
        </div>

        <div className="header__toolbar">
          <button
            type="button"
            className={`header__toggle ${menuOpen ? 'header__toggle--open' : ''}`}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {menuOpen && (
        <button
          type="button"
          className="header__backdrop"
          aria-label="Cerrar menú"
          onClick={closeMenu}
        />
      )}
    </header>
  );
}
