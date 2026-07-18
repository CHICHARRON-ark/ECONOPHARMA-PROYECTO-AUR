import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ScrollToTop from './ScrollToTop';

export default function Layout() {
  const { pathname } = useLocation();
  const hideFooter = pathname === '/login';

  return (
    <div className={`app-layout${hideFooter ? ' app-layout--auth' : ''}`}>
      <ScrollToTop />
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      <main
        id="contenido-principal"
        className={`main${hideFooter ? ' main--auth' : ''}`}
        tabIndex={-1}
      >
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}
