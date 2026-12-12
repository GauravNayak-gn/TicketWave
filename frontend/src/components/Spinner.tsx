interface SpinnerProps {
  className?: string;
}

export function Spinner({ className = 'h-5 w-5' }: SpinnerProps) {
  return (
    <svg className={`animate-spin text-accent ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle
        className="opacity-15"
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 0 1 4 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

/** Full-height centered loader used by route guards and page loads. */
export function PageLoader({ label = 'Fetching seats…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-3" role="status">
      <Spinner className="h-5 w-5" />
      <span className="eyebrow text-ink-soft">{label}</span>
    </div>
  );
}
