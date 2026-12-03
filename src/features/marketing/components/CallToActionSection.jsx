import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function CallToActionSection() {
  return (
    <section className="cta-section">
      <div className="container cta-inner">
        <div>
          <p className="eyebrow">THE NEXT GREAT GATHERING</p>
          <h2>
            It begins with <em>an invitation.</em>
          </h2>
          <p>Pick a template. Add your own touch. Let the good times find their way to you.</p>
        </div>
        <Link to="/create" className="btn btn-white">
          Start planning free <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
