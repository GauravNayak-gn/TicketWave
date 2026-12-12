interface BarcodeProps {
  /** Any string — the pattern is deterministic per seed (same code → same bars). */
  seed: string;
  className?: string;
}

/**
 * A decorative barcode rendered from the seed's char codes. Purely cosmetic
 * ticket furniture — not a scannable symbology.
 */
export function Barcode({ seed, className = '' }: BarcodeProps) {
  const bars: { w: number; gap: number }[] = [];
  let acc = 0;
  for (let i = 0; i < seed.length; i++) {
    acc = (acc * 31 + seed.charCodeAt(i)) % 997;
    bars.push({ w: 1 + (acc % 3), gap: 1 + ((acc >> 3) % 2) });
  }
  // Repeat the seed enough times to fill the strip on wide layouts.
  const repeats = Math.max(2, Math.ceil(56 / Math.max(4, bars.length)));
  const pattern = Array.from({ length: repeats }).flatMap(() => bars);

  return (
    <div className={`flex items-stretch overflow-hidden ${className}`} aria-hidden="true">
      {pattern.map((b, i) => (
        <span
          key={i}
          style={{ width: `${b.w}px`, marginRight: `${b.gap}px` }}
          className="bg-current"
        />
      ))}
    </div>
  );
}
