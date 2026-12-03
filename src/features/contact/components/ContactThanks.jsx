export default function ContactThanks({ onReset }) {
  return (
    <div role="status">
      <h2>Thank you for reaching out.</h2>
      <p>Your message has been securely saved for the team.</p>
      <button type="button" className="btn btn-outline" onClick={onReset}>
        Send another message
      </button>
    </div>
  );
}
