import ContactForm from './components/ContactForm';
import ContactIntro from './components/ContactIntro';
import ContactThanks from './components/ContactThanks';
import { useContactForm } from './hooks/useContactForm';

export default function Contact() {
  const contact = useContactForm();
  return (
    <main className="subpage">
      <div className="container contact-layout">
        <ContactIntro />
        <section className="detail-box">
          {contact.sent ? (
            <ContactThanks onReset={contact.reset} />
          ) : (
            <ContactForm
              values={contact.values}
              change={contact.change}
              submit={contact.submit}
              busy={contact.busy}
              error={contact.error}
            />
          )}
        </section>
      </div>
    </main>
  );
}
