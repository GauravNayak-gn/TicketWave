/** Seat availability as fine print with a live status dot. */
export function SeatsBadge({ seats }: { seats: number }) {
  if (seats === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-medium tracking-wide text-danger">
        <span className="h-1.5 w-1.5 rounded-full bg-danger" />
        SOLD OUT
      </span>
    );
  }
  if (seats <= 10) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-medium tracking-wide text-warn">
        <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-warn" />
        ONLY {seats} LEFT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] font-medium tracking-wide text-ok">
      <span className="h-1.5 w-1.5 rounded-full bg-ok" />
      {seats} SEATS OPEN
    </span>
  );
}
