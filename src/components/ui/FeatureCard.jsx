// Shared by the homepage highlights and the Features page.
export default function FeatureCard({ icon: Icon, title, children, label, highlight = false }) {
  return (
    <article className={highlight ? 'feature-box feature-box-highlight' : 'feature-box'}>
      <div className="feature-icon">
        <Icon />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
      {label && <span>{label}</span>}
    </article>
  );
}
