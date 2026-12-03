export default function BloomArtwork() {
  return (
    <svg
      className="bloom-artwork"
      viewBox="0 0 600 260"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor" opacity=".22">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="300"
            cy="75"
            rx="42"
            ry="60"
            transform={`rotate(${angle} 300 130)`}
          />
        ))}
      </g>
      <circle cx="300" cy="130" r="30" fill="currentColor" opacity=".38" />
      <g fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".4">
        <path d="M30 245Q75 95 180 45M420 260Q470 155 575 100" />
        <ellipse cx="95" cy="140" rx="42" ry="16" transform="rotate(-40 95 140)" />
        <ellipse cx="130" cy="99" rx="40" ry="16" transform="rotate(25 130 99)" />
        <ellipse cx="510" cy="165" rx="42" ry="16" transform="rotate(-30 510 165)" />
      </g>
    </svg>
  );
}
