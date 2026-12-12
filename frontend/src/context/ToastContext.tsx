import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (type: ToastType, message: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TAGS: Record<ToastType, string> = {
  success: 'OK',
  error: 'ERR',
  info: 'NOTE',
};

const RAILS: Record<ToastType, string> = {
  success: 'bg-ok',
  error: 'bg-danger',
  info: 'bg-accent',
};

const BARS: Record<ToastType, string> = {
  success: 'bg-ok',
  error: 'bg-danger',
  info: 'bg-accent',
};

/** Ink card, coloured rail, mono tag, 4.2s life bar. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((type: ToastType, message: string) => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed top-4 right-4 z-[100] flex w-[21rem] max-w-[calc(100vw-2rem)] flex-col gap-2.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="toast-in pointer-events-auto relative overflow-hidden rounded-lg border border-ink bg-ink text-paper-raised shadow-hard-sm"
          >
            <span className={`absolute top-0 left-0 h-full w-1 ${RAILS[t.type]}`} aria-hidden="true" />
            <div className="flex items-baseline gap-2.5 py-2.5 pr-4 pl-4">
              <span className="eyebrow shrink-0 text-paper-raised/70">{TAGS[t.type]}</span>
              <span className="text-sm leading-snug font-medium">{t.message}</span>
            </div>
            <span className={`toast-life absolute bottom-0 left-0 h-0.5 w-full ${BARS[t.type]}`} aria-hidden="true" />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return ctx;
}
