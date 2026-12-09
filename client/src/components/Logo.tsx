import logo from '../brand/logo.json';

// Vector paths traced from the official Arka Seeds logo (client/src/brand/logo.json).
const vb = (v: number[]) => v.join(' ');
const markRatio = logo.mark.viewBox[2]! / logo.mark.viewBox[3]!;
const wordRatio = logo.wordmark.viewBox[2]! / logo.wordmark.viewBox[3]!;

/** The leaf mark. `size` is the height in pixels. */
export function LogoMark({ size = 40, title, className }: { size?: number; title?: string; className?: string }) {
  return (
    <svg
      className={className}
      width={Math.round(size * markRatio)}
      height={size}
      viewBox={vb(logo.mark.viewBox)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {logo.mark.paths.map((p, i) => (
        <path key={i} fill={p.fill} fillRule="evenodd" d={p.d} />
      ))}
    </svg>
  );
}

/** "ARKA SEEDS" lettering from the logo. Uses the logo green, or `color` (e.g. white on dark backgrounds). */
export function Wordmark({ height = 22, color = logo.wordmark.fill, className }: { height?: number; color?: string; className?: string }) {
  return (
    <svg className={className} width={Math.round(height * wordRatio)} height={height} viewBox={vb(logo.wordmark.viewBox)} aria-hidden="true">
      <path fill={color} fillRule="evenodd" d={logo.wordmark.d} />
    </svg>
  );
}

/** Mark above the lettering, as on the packaging. `size` is the total height. */
export function LogoFull({ size = 120, title = 'Arka Seeds' }: { size?: number; title?: string }) {
  const [x, y, w, h] = logo.full.viewBox as [number, number, number, number];
  return (
    <svg width={Math.round((size * w) / h)} height={size} viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={title}>
      {logo.mark.paths.map((p, i) => (
        <path key={i} fill={p.fill} fillRule="evenodd" d={p.d} />
      ))}
      <path fill={logo.wordmark.fill} fillRule="evenodd" d={logo.wordmark.d} />
    </svg>
  );
}
