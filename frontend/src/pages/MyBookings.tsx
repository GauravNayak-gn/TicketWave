import { useCallback, useEffect, useState } from 'react';
import type { Booking } from '../types';
import { bookingsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR, isPast } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { CategoryChip } from '../components/CategoryChip';

function StatusChip({ status }: { status: Booking['status'] }) {
  const style =
    status === 'CONFIRMED'
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-slate-200 text-slate-500 line-through';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}

export default function MyBookings() {
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings(await bookingsApi.mine());
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cancellable = (booking: Booking) =>
    booking.status === 'CONFIRMED' && !isPast(booking.event.dateTime);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingsApi.cancel(cancelTarget.id);
      toast('success', 'Booking cancelled — seats returned to the event');
      setCancelTarget(null);
      await load();
    } catch (e) {
      toast('error', apiError(e));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
      <p className="mt-1 text-sm text-slate-500">
        Every booking you made, newest first. Cancel any booking up until the event starts.
      </p>

      <div className="mt-8">
        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        ) : loading ? (
          <PageLoader />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Browse upcoming events and grab your first tickets."
          />
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <li
                key={booking.id}
                className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{booking.event.name}</h3>
                      <StatusChip status={booking.status} />
                      <CategoryChip category={booking.event.category} />
                    </div>
                    <p className="mt-1.5 text-sm text-slate-500">
                      {formatDateTime(booking.event.dateTime)} · {booking.event.venue}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Booked on {formatDateTime(booking.bookedAt)} · Code{' '}
                      <span className="font-mono">{booking.event.eventCode}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-slate-500">
                      <span className="font-semibold text-slate-900">{booking.tickets}</span>{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                      <span className="font-semibold text-slate-900">{formatINR(booking.totalPrice)}</span>
                    </p>
                    {cancellable(booking) && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="mt-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel booking?">
        {cancelTarget && (
          <>
            <p className="text-sm text-slate-600">
              Cancel <span className="font-semibold">{cancelTarget.tickets}</span> ticket(s) for{' '}
              <span className="font-semibold">{cancelTarget.event.name}</span>? The seats will be returned to
              the event immediately.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
              >
                {cancelling ? 'Cancelling…' : 'Yes, cancel it'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
