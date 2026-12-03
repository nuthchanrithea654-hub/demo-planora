import { Check, Heart, Sparkles } from 'lucide-react';
import InvitationDesign from '../../../components/invitation/InvitationDesign';
export default function HeroMockup() {
  return (
    <div
      className="dual-phones"
      role="img"
      aria-label="Sample Planora invitation and RSVP confirmation shown on two phones"
    >
      <div className="phone-halo" />
      <div className="device device-invite">
        <div className="device-island" />
        <div className="device-screen">
          <div className="device-brand">
            planora. <Sparkles size={13} />
          </div>
          <InvitationDesign
            compact
            showButton={false}
            event={{
              title: 'The Garden Party',
              description: 'An afternoon of sunshine, good company, and something sparkling.',
              date: '2027-05-24',
              time: '16:30',
              location: 'The Rose Garden',
              templateId: 'petal',
            }}
          />
          <div className="device-cta">You’re on the guest list</div>
        </div>
        <div className="device-home" />
      </div>
      <div className="device device-rsvp">
        <div className="device-island" />
        <div className="device-screen confirmation-screen">
          <div className="device-brand">
            planora. <Sparkles size={13} />
          </div>
          <div className="confirmation-art">
            <Heart size={35} />
          </div>
          <p className="eyebrow">A DATE TO LOOK FORWARD TO</p>
          <h3>
            See you
            <br />
            <em>in the garden.</em>
          </h3>
          <p>
            Thanks for replying, Alex.
            <br />
            Good company is on its way.
          </p>
          <div className="sample-response">
            <span>
              <Check size={15} /> Going
            </span>
            <strong>2 guests</strong>
          </div>
          <small>
            The Garden Party
            <br />
            May 24 · 4:30 PM
          </small>
          <div className="device-cta">Response confirmed</div>
        </div>
        <div className="device-home" />
      </div>
      <span className="phone-caption">YOUR MOMENTS, BEAUTIFULLY CONNECTED</span>
    </div>
  );
}
