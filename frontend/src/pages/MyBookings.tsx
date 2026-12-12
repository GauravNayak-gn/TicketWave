import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Booking } from '../types';
import { bookingsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR, isPast } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { CategoryChip } from '../components/CategoryChip';
import { Barcode } from '../components/Barcode';

function StatusStamp({ status }: { status: Booking['status'] }) {
  if (status === 'CONFIRMED') {
    return <span className="stamp text-ok">Confirmed</span>;
  }
  return <span className="stamp -rotate-3 text-ink-faint line-through">Cancelled</span>;
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 px-5 py-3">
      <p className="eyebrow text-ink-faint">{label}</p>
      <p className="display mt-1 text-xl font-semibold tracking-tight text-ink">{value}</p>
    </div>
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

  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
  const upcoming = confirmed.filter((b) => !isPast(b.event.dateTime));
  const spend = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="eyebrow reveal text-accent">Your wallet</p>
      <h1 className="display reveal mt-3 text-4xl font-semibold tracking-tight text-ink" style={{ '--i': 1 } as CSSProperties}>
        My bookings
      </h1>
      <p className="reveal mt-3 max-w-xl text-sm leading-relaxed text-ink-soft" style={{ '--i': 2 } as CSSProperties}>
        Every booking you made, newest first. Cancel any booking up until the event starts —
        seats go straight back on sale.
      </p>

      {/* Ledger strip */}
      {!loading && bookings.length > 0 && (
        <div
          className="reveal mt-8 flex divide-x-2 divide-dashed divide-ink/20 rounded-xl border-2 border-ink bg-paper-raised shadow-hard"
          style={{ '--i': 3 } as CSSProperties}
        >
          <StatBlock label="Bookings" value={String(bookings.length)} />
          <StatBlock label="Upcoming" value={String(upcoming.length)} />
          <StatBlock label="Confirmed spend" value={formatINR(spend)} />
        </div>
      )}

      <div className="mt-8">
        {error ? (
          <div
            className="rounded-xl border-[1.5px] border-danger/40 bg-accent-tint px-4 py-3 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : loading ? (
          <PageLoader label="Loading your bookings…" />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Browse upcoming events and grab your first tickets — they'll appear here as printed stubs."
          />
        ) : (
          <ul className="space-y-5">
            {bookings.map((booking, i) => {
              const cancelled = booking.status !== 'CONFIRMED';
              return (
                <li
                  key={booking.id}
                  className="reveal flex flex-col sm:flex-row"
                  style={{ '--i': i } as CSSProperties}
                >
                  {/* Main section */}
                  <div
                    className={`flex-1 rounded-t-xl border-2 border-b-0 border-ink bg-paper-raised p-5 shadow-hard sm:rounded-r-none sm:rounded-bl-xl sm:border-b-2 sm:rounded-tr-none ${
                      cancelled ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="display text-lg leading-snug font-semibold text-ink">
                        {booking.event.name}
                      </h3>
                      <StatusStamp status={booking.status} />
                      <CategoryChip category={booking.event.category} />
                    </div>
                    <p className="mt-2 font-mono text-xs text-ink-soft">
                      {formatDateTime(booking.event.dateTime)} · {booking.event.venue}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-ink-faint">
                      Booked {formatDateTime(booking.bookedAt)} · Code {booking.event.eventCode}
                    </p>
                  </div>

                  {/* Stub */}
                  <div className="relative flex items-center gap-4 rounded-b-xl border-2 border-t-0 border-ink bg-paper p-5 shadow-hard sm:w-60 sm:flex-col sm:items-stretch sm:justify-between sm:gap-3 sm:rounded-r-xl sm:rounded-l-none sm:border-l-0 sm:border-t-2">
                    {/* Tear line with punched notches */}
                    <span className="perf-v absolute inset-y-0 left-0 hidden sm:block" aria-hidden="true" />
                    <span className="notch notch-t -left-2.5 hidden sm:block" aria-hidden="true" />
                    <span className="notch notch-b -left-2.5 hidden sm:block" aria-hidden="true" />

                    <div className="min-w-24 sm:min-w-0">
                      <p className="eyebrow text-ink-faint">
                        {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </p>
                      <p className="display mt-0.5 text-xl font-semibold tracking-tight text-ink">
                        {formatINR(booking.totalPrice)}
                      </p>
                    </div>

                    <div className="sm:w-full">
                      {cancellable(booking) ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(booking)}
                          className="btn btn-danger btn-sm w-full sm:w-auto"
                        >
                          Cancel booking
                        </button>
                      ) : (
                        <Barcode
                          seed={booking.id}
                          className="h-4 max-w-full text-ink/40 sm:h-5"
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel booking?">
        {cancelTarget && (
          <>
            <p className="text-sm leading-relaxed text-ink-soft">
              Cancel{' '}
              <span className="font-semibold text-ink">
                {cancelTarget.tickets} {cancelTarget.tickets === 1 ? 'ticket' : 'tickets'}
              </span>{' '}
              for <span className="font-semibold text-ink">{cancelTarget.event.name}</span>? The
              seats will be returned to the event immediately.
            </p>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setCancelTarget(null)} className="btn btn-ghost flex-1">
                Keep booking
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling}
                className="btn btn-accent flex-1"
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
