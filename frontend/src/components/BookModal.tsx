import { useEffect, useState } from 'react';
import type { Booking, Event } from '../types';
import { eventsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR } from '../lib/format';
import { Modal } from './Modal';
import { CategoryChip } from './CategoryChip';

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
      <div className="rounded-xl bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-semibold text-slate-900">{event.name}</h4>
            <p className="mt-0.5 text-sm text-slate-500">{formatDateTime(event.dateTime)}</p>
          </div>
          <CategoryChip category={event.category} />
        </div>
        <p className="mt-3 text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{formatINR(event.ticketPrice)}</span> per ticket ·{' '}
          {event.seatsAvailable} seats left
        </p>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-slate-700">Number of tickets</p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => changeQuantity(-1)}
            disabled={quantity <= 1}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 text-lg font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label="Remove one ticket"
          >
            −
          </button>
          <span className="w-10 text-center text-xl font-bold text-slate-900" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => changeQuantity(1)}
            disabled={quantity >= maxTickets}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 text-lg font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            aria-label="Add one ticket"
          >
            +
          </button>
          <span className="ml-auto text-sm text-slate-500">max {maxTickets}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
        <span className="text-sm font-medium text-slate-600">Total price</span>
        <span className="text-lg font-bold text-indigo-700">{formatINR(event.ticketPrice * quantity)}</span>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={submitting}
          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
        >
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </div>
    </Modal>
  );
}
