import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function InvitationUnavailable() {
  return (
    <main className="subpage">
      <div className="container invite-missing">
        <Sparkles size={32} />
        <h1>This invitation isn't available</h1>
        <p>The event may be a draft or the link may have changed.</p>
        <Link to="/" className="btn btn-dark">
          Explore Planora
        </Link>
      </div>
    </main>
  );
}
