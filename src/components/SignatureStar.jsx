/** Planora's eight-point signature, rendered as a shape rather than an emoji glyph. */
export default function SignatureStar({ className = '', size = '1em', color = 'currentColor' }) {
  return (
    <svg
      className={`signature-star ${className}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill={color}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M44 3h12l2 29 22-19 8 8-20 22 29 1v12l-29 2 20 22-8 8-22-20-2 29H44l-2-29-22 20-8-8 20-22-29-2V44l29-1-20-22 8-8 22 19z" />
    </svg>
  );
}
