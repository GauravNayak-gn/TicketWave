import { useEffect, useState } from 'react';
import type { Booking, Event } from '../types';
import { eventsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR } from '../lib/format';
import { Modal } from './Modal';
import { CategoryChip } from './CategoryChip';
import { Barcode } from './Barcode';
import { MinusIcon, PlusIcon } from './icons';

interface BookModalProps {
  event: Event | null;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

/** Ticket quantity picker with live total, wired to POST /api/events/:id/book. */
export function BookModal({ event, onClose, onBooked }: BookModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reset the dialog every time it opens for a (possibly different) event.
  useEffect(() => {
    setQuantity(1);
    setError('');
  }, [event]);

  if (!event) return null;

  const maxTickets = Math.min(event.seatsAvailable, 10);

  const changeQuantity = (delta: number) => {
    setQuantity((q) => Math.min(maxTickets, Math.max(1, q + delta)));
  };

  const confirm = async () => {
    setSubmitting(true);
    setError('');
    try {
      const booking = await eventsApi.book(event.id, quantity);
      onBooked(booking);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Book tickets">
      {/* Ticket summary */}
      <div className="rounded-lg border-[1.5px] border-ink/20 bg-paper p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="display text-base font-semibold text-ink">{event.name}</h4>
            <p className="mt-1 font-mono text-xs text-ink-soft">{formatDateTime(event.dateTime)}</p>
            <p className="mt-0.5 font-mono text-xs text-ink-soft">{event.venue}</p>
          </div>
          <CategoryChip category={event.category} />
        </div>
        <div className="perf-h my-3" aria-hidden="true" />
        <p className="font-mono text-xs text-ink-soft">
          <span className="font-semibold text-ink">{formatINR(event.ticketPrice)}</span> per ticket ·{' '}
          {event.seatsAvailable} seats open
        </p>
      </div>

      {/* Quantity stepper */}
      <div className="mt-5 flex items-center justify-between">
        <span className="eyebrow text-ink-soft">Tickets</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => changeQuantity(-1)}
            disabled={quantity <= 1}
            className="grid h-9 w-9 place-items-center rounded-lg border-[1.5px] border-ink text-ink transition hover:bg-ink hover:text-paper-raised disabled:cursor-not-allowed disabled:border-ink/20 disabled:text-ink-faint disabled:hover:bg-transparent disabled:hover:text-ink-faint"
            aria-label="Remove one ticket"
          >
            <MinusIcon className="h-4 w-4" />
          </button>
          <span
            className="display w-10 text-center text-2xl font-semibold tabular-nums"
            aria-live="polite"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => changeQuantity(1)}
            disabled={quantity >= maxTickets}
            className="grid h-9 w-9 place-items-center rounded-lg border-[1.5px] border-ink text-ink transition hover:bg-ink hover:text-paper-raised disabled:cursor-not-allowed disabled:border-ink/20 disabled:text-ink-faint disabled:hover:bg-transparent disabled:hover:text-ink-faint"
            aria-label="Add one ticket"
          >
            <PlusIcon className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] text-ink-faint">max {maxTickets}</span>
        </div>
      </div>

      {/* Total */}
      <div className="mt-5 border-t-2 border-dashed border-ink/25 pt-4">
        <div className="flex items-baseline justify-between">
          <span className="eyebrow text-ink-soft">
            Total · {quantity} {quantity === 1 ? 'ticket' : 'tickets'}
          </span>
          <span className="display text-2xl font-semibold tracking-tight text-ink">
            {formatINR(event.ticketPrice * quantity)}
          </span>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border-[1.5px] border-danger/40 bg-accent-tint px-3 py-2 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button type="button" onClick={onClose} className="btn btn-ghost flex-1">
          Cancel
        </button>
        <button type="button" onClick={confirm} disabled={submitting} className="btn btn-accent flex-1">
          {submitting ? 'Printing…' : 'Confirm booking'}
        </button>
      </div>

      <Barcode seed={event.eventCode} className="mt-5 h-3.5 text-ink/35" />
    </Modal>
  );
}
