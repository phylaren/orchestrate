import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="card empty">
      <h1>404</h1>
      <p>Сторінку не знайдено.</p>
      <Link to="/households" className="btn btn-primary">
        До домогосподарств
      </Link>
    </div>
  );
}
