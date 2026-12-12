import type { CSSProperties } from 'react';
import type { Event } from '../types';
import { formatDateTime, formatINR, isPast } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { CategoryChip } from './CategoryChip';
import { SeatsBadge } from './SeatsBadge';
import { Barcode } from './Barcode';
import { CalendarIcon, PinIcon } from './icons';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
  /** Position in the grid — drives the staggered entrance. */
  index?: number;
}

/** A printed ticket stub: border, perforation with punched notches, barcode. */
export function EventCard({ event, onBook, index = 0 }: EventCardProps) {
  const { user } = useAuth();
  const soldOut = event.seatsAvailable === 0;
  const started = isPast(event.dateTime);
  const bookable = !soldOut && !started;
  // Staff manage events from the console — booking is a customer action,
  // and admins have no "My Bookings" view to land in afterwards.
  const isStaff = user?.role === 'ADMIN';

  return (
    <article
      className="reveal group flex flex-col rounded-xl border-2 border-ink bg-paper-raised shadow-hard transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-hard-lg"
      style={{ '--i': index } as CSSProperties}
    >
      <div className="flex-1 p-5">
        <div className="flex items-center justify-between gap-2">
          <CategoryChip category={event.category} />
          <span className="font-mono text-[10px] tracking-wider text-ink-faint">
            {event.eventCode}
          </span>
        </div>

        <h3 className="display mt-3 line-clamp-2 text-lg leading-snug font-semibold text-ink">
          {event.name}
        </h3>

        <div className="mt-3 space-y-1.5 text-[13px] text-ink-soft">
          <p className="flex items-center gap-2">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
            {formatDateTime(event.dateTime)}
          </p>
          <p className="flex items-center gap-2">
            <PinIcon className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
        </div>
      </div>

      {/* Perforation — the tear line across the stub. */}
      <div className="perf-h relative" aria-hidden="true">
        <span className="notch notch-l -top-2.5" />
        <span className="notch notch-r -top-2.5" />
      </div>

      <div className="p-4 pt-3.5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="display text-2xl font-semibold tracking-tight text-ink">
              {formatINR(event.ticketPrice)}
            </p>
            <p className="eyebrow mt-0.5 text-ink-faint">per ticket</p>
            <div className="mt-2">
              <SeatsBadge seats={event.seatsAvailable} />
            </div>
          </div>
          {isStaff ? (
            <span
              className="stamp shrink-0 text-ink-faint"
              title="Staff account — events are managed from the console"
            >
              Staff
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onBook(event)}
              disabled={!bookable}
              className="btn btn-accent"
            >
              {soldOut ? 'Sold out' : started ? 'Started' : 'Book'}
            </button>
          )}
        </div>

        <Barcode seed={event.eventCode} className="mt-3.5 h-4 text-ink/45" />
      </div>
    </article>
  );
}
