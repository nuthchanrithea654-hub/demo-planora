import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, LayoutTemplate, MessageCircleHeart, MousePointer2 } from 'lucide-react';

const steps = [
  { icon: LayoutTemplate, step: '01', title: 'Pick your look', text: 'Choose an invitation template that fits your celebration.' },
  { icon: MousePointer2, step: '02', title: 'Make it yours', text: 'Personalize the wording, colors, image, date, and RSVP options.' },
  { icon: MessageCircleHeart, step: '03', title: 'Share the joy', text: 'Publish your page, collect replies, and manage the details.' },
];

export default function HowItWorks() {
  return (
    <section className="how-section section-pad" id="how-it-works">
      <div className="container how-grid">
        <div className="how-intro">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>
            Less planning.
            <br />
            <em>More celebrating.</em>
          </h2>
          <p>Everything you need to turn a date on the calendar into a day everyone remembers.</p>
          <Link to="/create" className="btn btn-coral">
            Let's make something lovely <ArrowRight size={17} />
          </Link>
        </div>
        <div className="steps-list">
          {steps.map(({ icon: Icon, step, title, text }) => (
            <div className="step" key={step}>
              <div className="step-number">{step}</div>
              <div className="step-icon">
                <Icon size={23} />
              </div>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <ArrowUpRight size={18} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
