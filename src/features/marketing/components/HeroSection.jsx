import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import HeroMockup from './HeroMockup';
import PurposePicker from './PurposePicker';

export default function HeroSection() {
  return (
    <section className="hero-section">
      <div className="hero-decoration hero-decoration-one" />
      <div className="hero-decoration hero-decoration-two" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-line" /> THOUGHTFUL EVENTS START HERE
          </p>
          <h1>
            <span className="hero-heading-line">Make room for</span>
            <span className="hero-heading-line">
              <em>moments</em> worth
            </span>
            <span className="hero-heading-line">
              remembering<span className="h1-period">.</span>
            </span>
          </h1>
          <p className="hero-lead">
            Create beautiful invitations, bring your people together, and keep every little detail
            wonderfully organized.
          </p>
          <div className="hero-actions">
            <Link to="/create" className="btn btn-dark btn-large">
              Create your event <ArrowRight size={18} />
            </Link>
            <Link to="/templates" className="text-link underline-link">
              Explore templates <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="hero-mini-note">
            <span className="mini-sparkle">
              <Sparkles size={15} />
            </span>{' '}
            No design skills needed. Guests never need an account.
          </div>
        </div>
        <HeroMockup />
      </div>
      <PurposePicker />
    </section>
  );
}
