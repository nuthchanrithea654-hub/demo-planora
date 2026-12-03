import { CalendarCheck2, MessageCircleHeart, ShieldCheck } from 'lucide-react';
import FeatureCard from '../../../components/ui/FeatureCard';
import SectionIntro from '../../../components/ui/SectionIntro';

export default function FeatureHighlights() {
  return (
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
          <FeatureCard icon={MessageCircleHeart} title="Effortless RSVPs" label="01 / INVITATIONS">
            Collect guest responses, plus-ones, and optional notes in one tidy place.
          </FeatureCard>
          <FeatureCard icon={CalendarCheck2} title="Your planning hub" label="02 / ORGANIZATION" highlight>
            See upcoming events, manage checklists, and stay on top of the calendar.
          </FeatureCard>
          <FeatureCard icon={ShieldCheck} title="Guest-friendly by design" label="03 / EXPERIENCE">
            Beautiful invitation pages that feel natural on phones, tablets, and desktops.
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}
