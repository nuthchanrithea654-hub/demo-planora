import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <h1>That page wandered off.</h1>
      <Link className="btn btn-dark" to="/">
        Back to Planora
      </Link>
    </main>
  );
}
