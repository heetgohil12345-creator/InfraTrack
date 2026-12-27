/**
 * Custom monogram / glass badge logo generated from any module or entity name.
 * Replaces emojis across all pages with a clean, consistent visual mark.
 */
export default function BrandMark({ name = 'IT', icon: Icon = null, variant = 'blue', size = 28 }) {
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w =>w[0]?.toUpperCase() || '')
    .join('') || 'IT';

  const palettes = {
    blue: 'linear-gradient(135deg, rgba(55, 65, 92, 0.88), rgba(24, 26, 47, 0.95))',
    green: 'linear-gradient(135deg, rgba(180, 24, 45, 0.85), rgba(84, 22, 43, 0.95))',
    teal: 'linear-gradient(135deg, rgba(253, 164, 129, 0.35), rgba(36, 46, 73, 0.9))',
  };

  return (
    <span
      aria-hidden="true"
      className="brand-mark"
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(6, Math.round(size * 0.28)),
        background: palettes[variant] || palettes.blue,
        border: '1px solid rgba(255, 255, 255, 0.18)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 2px 8px rgba(0, 0, 0, 0.28)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#f2f7fb',
        fontSize: Math.max(10, Math.round(size * 0.38)),
        fontWeight: 800,
        letterSpacing: '0.02em',
        flexShrink: 0,
      }}
    >      {Icon ? <Icon size={Math.round(size * 0.56)} strokeWidth={2.1} />: initials}
    </span>  );
}
