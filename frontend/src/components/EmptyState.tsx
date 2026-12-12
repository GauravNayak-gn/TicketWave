interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed border-ink/25 bg-paper-raised px-6 py-16 text-center">
      <svg
        className="h-10 w-10 text-ink-faint"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M2 9a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2Zm10.5-4v2a.5.5 0 0 1-1 0V5h-9v4.1a4.5 4.5 0 0 1 0 5.8V19h9v-2a.5.5 0 0 1 1 0v2h9v-4.1a4.5 4.5 0 0 1 0-5.8V5h-9Z" />
      </svg>
      <h3 className="display mt-5 text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
