/** Arka Seeds mark: a fan of leaves above two curved strokes (drawn from the brochure logo). */
export function LogoMark({ size = 40, title }: { size?: number; title?: string }) {
  const leaves = [-62, -40, -20, 0, 20, 40, 62];
  const fills = ['#7cb342', '#43a047', '#2e7d32', '#1b5e20', '#2e7d32', '#43a047', '#7cb342'];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {leaves.map((a, i) => (
        <path key={a} d="M50 52 C43 40 44 22 50 8 C56 22 57 40 50 52 Z" fill={fills[i]} transform={`rotate(${a} 50 56)`} />
      ))}
      <path d="M47 60 C30 58 18 66 18 78 C18 88 27 94 38 92" fill="none" stroke="#1c2a1f" strokeWidth="7" strokeLinecap="round" />
      <path d="M53 60 C70 58 82 66 82 78 C82 88 73 94 62 92" fill="none" stroke="#1f5e2e" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
