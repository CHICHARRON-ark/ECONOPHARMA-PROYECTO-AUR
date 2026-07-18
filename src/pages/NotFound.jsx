import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page empty-state not-found-page">
      <p className="not-found-page__code">404</p>
      <h1>Página no encontrada</h1>
      <p>La página que buscas no existe o no tienes acceso a ella.</p>
      <Link to="/" className="btn btn--primary">
        Volver al inicio
      </Link>
    </div>
  );
}
