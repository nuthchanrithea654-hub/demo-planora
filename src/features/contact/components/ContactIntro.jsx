import { Mail, Phone } from 'lucide-react';

export default function ContactIntro() {
  return (
    <section>
      <p className="eyebrow">LET’S TALK</p>
      <h1>
        Good gatherings begin
        <br />
        with a conversation.
      </h1>
      <p className="muted">Have a question or an idea for Planora? We’d love to hear it.</p>
      <p>
        <Mail size={18} /> {import.meta.env.VITE_CONTACT_EMAIL || 'Contact email : planora168@gmail.com'}
      </p>
      <p>
        <Phone size={18} /> {import.meta.env.VITE_CONTACT_PHONE || 'Contact phone : +855 (012) 345-6789'}
      </p>
    </section>
  );
}
