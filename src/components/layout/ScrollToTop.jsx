import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Al cambiar de apartado (Inicio, Servicios, etc.), lleva la vista arriba. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const el = id ? document.getElementById(id) : null;
      if (el) {
        el.scrollIntoView();
        return;
      }
    }

    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const main = document.getElementById('contenido-principal');
    if (main) main.scrollTop = 0;
  }, [pathname, hash]);

  return null;
}
