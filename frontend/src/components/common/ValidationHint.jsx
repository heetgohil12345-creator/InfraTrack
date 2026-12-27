export default function ValidationHint({ message }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        fontSize: '0.72rem',
        fontWeight: 600,
        color: '#fca5a5',
        marginTop: 4,
        lineHeight: 1.35,
      }}
    >
      {message}
    </div>
  );
}
