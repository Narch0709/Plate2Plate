// Adjacent text or the owning control supplies the accessible name.
export default function Icon({ glyph: Glyph, size = 18, className = "", fill = "none" }) {
  return (
    <Glyph
      aria-hidden="true"
      focusable="false"
      size={size}
      strokeWidth={1.8}
      fill={fill}
      className={`inline-block shrink-0 align-[-0.18em] ${className}`}
    />
  );
}
