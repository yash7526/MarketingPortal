export default function ComingSoon({ eyebrow, title, body }) {
  return (
    <div>
      <section style={s.hero}>
        <p style={s.eyebrow}>{eyebrow}</p>
        <h1 style={s.h1}>{title}</h1>
      </section>
      <div style={s.card}>
        <svg width={30} height={30} fill="none" stroke="#c7cdd4" strokeWidth={1.6} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={12} cy={12} r={10} />
          <path d="M12 8v4l2.5 2.5" />
        </svg>
        <p style={s.body}>{body}</p>
      </div>
    </div>
  );
}

const s = {
  hero:    { marginBottom: 32 },
  eyebrow: { font: "600 9.5px 'Courier New', monospace", letterSpacing: '0.1em', color: '#9198a2', margin: '0 0 8px', textTransform: 'uppercase' },
  h1:      { margin: 0, fontSize: 32, letterSpacing: -1.5, fontWeight: 600 },
  card: {
    background: '#fff', border: '1px solid #eaecef', borderRadius: 12,
    padding: '48px 32px', maxWidth: 480,
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
    textAlign: 'center',
  },
  body: { margin: 0, color: '#74808b', fontSize: 13, lineHeight: 1.7 },
};
