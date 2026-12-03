export default function SectionIntro({ eyebrow, title, description, aside, headingAs: Heading = 'h2' }) {
  return (
    <div className="section-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <Heading>{title}</Heading>
        {description && <p className="muted intro-desc">{description}</p>}
      </div>
      {aside && <div>{aside}</div>}
    </div>
  );
}
