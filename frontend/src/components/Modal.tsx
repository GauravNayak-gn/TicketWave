import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { CloseIcon } from './icons';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}

/**
 * Dialog: ink-bordered paper panel with the house hard shadow, entrance
 * motion, Escape-to-close and overlay click. Conditional rendering keeps
 * hidden dialogs out of the DOM entirely.
 */
export function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }: ModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    // Park focus somewhere sane so Tab cycles from a predictable place.
    closeButtonRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true">
      <div
        className="overlay-in absolute inset-0 bg-ink/60 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`modal-in relative w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-xl border-2 border-ink bg-paper-raised shadow-hard-lg`}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4">
          <h3 className="display text-xl font-semibold tracking-tight text-ink">{title}</h3>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-lg border border-ink/25 p-1.5 text-ink-soft transition hover:border-ink hover:bg-ink hover:text-paper-raised"
            aria-label="Close dialog"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="perf-h mx-6" aria-hidden="true" />
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
