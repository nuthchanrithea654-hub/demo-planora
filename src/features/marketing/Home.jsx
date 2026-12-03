import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  HeartHandshake,
  LayoutTemplate,
  MessageCircleHeart,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import HeroMockup from '../../components/HeroMockup';
import TemplateCard from '../../components/TemplateCard';
import { SectionIntro } from '../../components/Layout';
import { templates } from '../../data/templates';

const purposes = [
  {
    title: 'A personal celebration',
    sub: 'Weddings, birthdays & dinners',
    icon: HeartHandshake,
    copy: 'Beautiful invitations, thoughtful RSVPs, and all your favorite people in one place.',
  },
  {
    title: 'A community gathering',
    sub: 'Socials, meetups & game nights',
    icon: Users,
    copy: 'Turn a simple idea into a well-organized gathering worth showing up for.',
  },
  {
    title: 'A professional event',
    sub: 'Talks, workshops & more',
    icon: CalendarCheck2,
    copy: 'Keep schedules, guests, and preparations clear from first invite to final thank-you.',
  },
];

export default function Home() {
  const [purpose, setPurpose] = useState(0);
  return (
    <>
      <main>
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
                <span className="hero-heading-line"><em>moments</em> worth</span>
                <span className="hero-heading-line">remembering<span className="h1-period">.</span></span>
              </h1>
              <p className="hero-lead">
                Create beautiful invitations, bring your people together, and keep every little
                detail wonderfully organized.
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
                </span>
                {' '}No design skills needed. Guests never need an account.
              </div>
            </div>
            <HeroMockup />
          </div>
          <div className="container purpose-panel">
            <div className="purpose-label">WHAT ARE WE CELEBRATING?</div>
            <div className="purpose-grid">
              {purposes.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setPurpose(i)}
                  className={`purpose-card ${purpose === i ? 'is-selected' : ''}`}
                >
                  <item.icon size={19} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </span>
                  <ArrowUpRight size={17} className="purpose-arrow" />
                </button>
              ))}
            </div>
            <p className="purpose-summary">
              <Sparkles size={16} />
              {purposes[purpose].copy}
            </p>
          </div>
        </section>

        <section className="templates-section section-pad" id="templates">
          <div className="container">
            <SectionIntro
              eyebrow="THE CREATIVE STARTING POINT"
              title={
                <>
                  An invitation that <em>feels like you.</em>
                </>
              }
              description="Start with a considered design, then make it your own in a few easy steps."
              aside={
                <Link to="/templates" className="text-link section-link">
                  Browse all templates <ArrowUpRight size={17} />
                </Link>
              }
            />
            <div className="template-grid">
              {templates.map((item, i) => (
                <TemplateCard key={item.id} template={item} index={i} />
              ))}
            </div>
          </div>
        </section>

        <section className="how-section section-pad" id="how-it-works">
          <div className="container how-grid">
            <div className="how-intro">
              <p className="eyebrow">HOW IT WORKS</p>
              <h2>
                Less planning.
                <br />
                <em>More celebrating.</em>
              </h2>
              <p>
                Everything you need to turn a date on the calendar into a day everyone remembers.
              </p>
              <Link to="/create" className="btn btn-coral">
                Let's make something lovely <ArrowRight size={17} />
              </Link>
            </div>
            <div className="steps-list">
              {[
                {
                  icon: LayoutTemplate,
                  step: '01',
                  title: 'Pick your look',
                  text: 'Choose an invitation template that fits your celebration.',
                },
                {
                  icon: MousePointer2,
                  step: '02',
                  title: 'Make it yours',
                  text: 'Personalize the wording, colors, image, date, and RSVP options.',
                },
                {
                  icon: MessageCircleHeart,
                  step: '03',
                  title: 'Share the joy',
                  text: 'Publish your page, collect replies, and manage the details.',
                },
              ].map((s) => (
                <div className="step" key={s.step}>
                  <div className="step-number">{s.step}</div>
                  <div className="step-icon">
                    <s.icon size={23} />
                  </div>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                  <ArrowUpRight size={18} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="features-section section-pad" id="features">
          <div className="container">
            <SectionIntro
              eyebrow="EVERY LITTLE DETAIL"
              title={
                <>
                  The good kind of <em>organized.</em>
                </>
              }
              description="A beautifully simple workspace for the parts of event planning that matter most."
            />
            <div className="feature-grid">
              <div className="feature-box">
                <div className="feature-icon">
                  <MessageCircleHeart />
                </div>
                <h3>Effortless RSVPs</h3>
                <p>Collect guest responses, plus-ones, and optional notes in one tidy place.</p>
                <span>01 / INVITATIONS</span>
              </div>
              <div className="feature-box feature-box-highlight">
                <div className="feature-icon">
                  <CalendarCheck2 />
                </div>
                <h3>Your planning hub</h3>
                <p>See upcoming events, manage checklists, and stay on top of the calendar.</p>
                <span>02 / ORGANIZATION</span>
              </div>
              <div className="feature-box">
                <div className="feature-icon">
                  <ShieldCheck />
                </div>
                <h3>Guest-friendly by design</h3>
                <p>
                  Beautiful invitation pages that feel natural on phones, tablets, and desktops.
                </p>
                <span>03 / EXPERIENCE</span>
              </div>
            </div>
          </div>
        </section>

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
      </main>
    </>
  );
}
