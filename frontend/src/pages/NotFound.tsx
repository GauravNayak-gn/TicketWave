import { Link } from 'react-router-dom';
import { Barcode } from '../components/Barcode';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <p className="eyebrow reveal text-accent">Ticket not found</p>
      <p
        className="display reveal mt-2 text-[7rem] leading-none font-semibold tracking-tight text-ink sm:text-[10rem]"
        style={{ '--i': 1, textShadow: '6px 6px 0 var(--color-accent-tint)' } as React.CSSProperties}
      >
        404
      </p>
      <h1 className="display reveal mt-6 text-2xl font-semibold tracking-tight text-ink" style={{ '--i': 2 } as React.CSSProperties}>
        This page never existed.
      </h1>
      <p className="reveal mt-2 max-w-sm text-sm leading-relaxed text-ink-soft" style={{ '--i': 3 } as React.CSSProperties}>
        The URL you followed doesn't match anything in the box office. Let's get you back to the
        bill.
      </p>
      <div className="reveal mt-8" style={{ '--i': 4 } as React.CSSProperties}>
        <Link to="/" className="btn btn-primary">
          Back to events
        </Link>
      </div>

      {/* A stub that really doesn't exist */}
      <div
        className="reveal mt-12 w-72 rotate-2 rounded-xl border-2 border-dashed border-ink/25 bg-paper-raised px-5 py-4"
        style={{ '--i': 5 } as React.CSSProperties}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between">
          <span className="eyebrow text-ink-faint">Admit one</span>
          <span className="font-mono text-[10px] tracking-wider text-ink-faint">404-NF</span>
        </div>
        <p className="display mt-2 text-lg font-semibold text-ink/40">MISSING PAGE</p>
        <Barcode seed="404-NOT-FOUND" className="mt-3 h-4 text-ink/30" />
      </div>
    </div>
  );
}
