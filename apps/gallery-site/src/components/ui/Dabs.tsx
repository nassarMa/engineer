/** The signature: a painting's four colours as dabs of paint. Decorative. */
export function Dabs({ colors, className = "" }: { colors: readonly string[]; className?: string }) {
  return (
    <span className={`dabs ${className}`} aria-hidden="true">
      {colors.map((c) => (
        <i key={c} className="dab" style={{ background: c }} />
      ))}
    </span>
  );
}
