import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Planora home">
      <span className="brand-mark">
        <Sparkles size={19} strokeWidth={2.2} />
      </span>
      <span>
        planora<span className="brand-period">.</span>
      </span>
    </Link>
  );
}
