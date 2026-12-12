import type { ReactNode } from 'react';
import { Barcode } from './Barcode';

const MARQUEE_ITEMS = [
  'Arijit Singh Live',
  'FutureStack 2026',
  'MI vs CSK',
  'Hamlet — National Theatre',
  'Sunburn EDM Night',
  'Product Leaders Meetup',
  'Stand-up Comedy',
];

interface AuthShellProps {
  /** Mono eyebrow above the form heading. */
  eyebrow: string;
  /** Serif heading for the form side. */
  title: ReactNode;
  subtitle: string;
  /** Big copy for the ink panel. */
  headline: ReactNode;
  blurb: string;
  children: ReactNode;
  /** Link under the form ("New here? Create an account"). */
  footer: ReactNode;
  /** Optional card under the form (e.g. demo credentials). */
  aside?: ReactNode;
}

/**
 * Split-screen auth layout: an ink editorial panel with a marquee of the
 * current bill, and the form on paper. The ink panel collapses on small
 * screens so the form stays above the fold.
 */
export function AuthShell({ eyebrow, title, subtitle, headline, blurb, children, footer, aside }: AuthShellProps) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[5fr_6fr]">
      {/* Ink panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r-2 border-ink bg-ink lg:flex">
        <div className="p-10 pt-14 xl:p-14 xl:pt-16">
          <p className="eyebrow text-accent">TicketWave — box office</p>
          <h2 className="display mt-5 text-5xl leading-[1.08] font-semibold tracking-tight text-paper-raised">
            {headline}
          </h2>
          <p className="mt-6 max-w-md text-base leading-relaxed text-paper-raised/55">{blurb}</p>
        </div>

        <div>
          <div className="overflow-hidden border-y-2 border-dashed border-paper-raised/15 py-2.5" aria-hidden="true">
            <div className="marquee-track">
              {[0, 1].map((copy) => (
                <span key={copy} className="flex shrink-0 items-center">
                  {MARQUEE_ITEMS.map((item) => (
                    <span key={item} className="eyebrow flex items-center text-paper-raised/60">
                      <span className="px-5">{item}</span>
                      <span>·</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-end justify-between p-10 xl:p-14">
            <Barcode seed="TICKETWAVE-2026" className="h-6 w-44 text-paper-raised/30" />
            <p className="eyebrow text-paper-raised/30">Season 2026</p>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8 lg:py-16">
        <div className="w-full max-w-md">
          <p className="eyebrow text-accent">{eyebrow}</p>
          <h1 className="display mt-3 text-4xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-sm text-ink-soft">{footer}</p>
          {aside && <div className="mt-8">{aside}</div>}
        </div>
      </div>
    </div>
  );
}
