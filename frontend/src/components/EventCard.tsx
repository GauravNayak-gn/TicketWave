import type { Event } from '../types';
import { formatDateTime, formatINR, isPast } from '../lib/format';
import { CategoryChip, stripStyle } from './CategoryChip';
import { SeatsBadge } from './SeatsBadge';
import { CalendarIcon, PinIcon } from './icons';

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable === 0;
  const started = isPast(event.dateTime);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`h-1.5 ${stripStyle(event.category)}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <CategoryChip category={event.category} />
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-900">{event.name}</h3>

        <div className="space-y-1.5 text-sm text-slate-500">
          <p className="flex items-center gap-1.5">
            <CalendarIcon className="h-4 w-4 shrink-0 text-slate-400" />
            {formatDateTime(event.dateTime)}
          </p>
          <p className="flex items-center gap-1.5">
            <PinIcon className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-lg font-bold text-slate-900">{formatINR(event.ticketPrice)}</p>
            <p className="text-xs text-slate-500">per ticket</p>
            <div className="mt-2">
              <SeatsBadge seats={event.seatsAvailable} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            disabled={soldOut || started}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {soldOut ? 'Sold out' : started ? 'Started' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
