import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Booking, Event } from '../types';
import { emptyFilters, eventsApi } from '../api/endpoints';
import type { SearchFilters } from '../api/endpoints';
import { apiError } from '../api/client';
import { useDebounce } from '../hooks/useDebounce';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../lib/format';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { EmptyState } from '../components/EmptyState';
import { Barcode } from '../components/Barcode';
import { SearchIcon } from '../components/icons';

const MARQUEE_ITEMS = [
  'Admit one',
  'Concerts',
  'Conferences',
  'Sports',
  'Theatre',
  'Comedy nights',
  'Book in seconds',
];

function EventSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border-2 border-ink/15 bg-paper-raised p-5">
      <div className="flex items-center justify-between">
        <div className="h-5 w-20 rounded border border-ink/15" />
        <div className="h-3 w-16 rounded bg-ink/10" />
      </div>
      <div className="mt-4 h-4 w-3/4 rounded bg-ink/15" />
      <div className="mt-3 h-3 w-1/2 rounded bg-ink/10" />
      <div className="mt-3 h-3 w-2/3 rounded bg-ink/10" />
      <div className="mt-6 border-t-2 border-dashed border-ink/15 pt-4">
        <div className="h-6 w-16 rounded bg-ink/15" />
        <div className="mt-3 h-3 w-full rounded bg-ink/10" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters);
  const [bookTarget, setBookTarget] = useState<Event | null>(null);

  // Debounce keeps typing in the search box from firing a request per keystroke.
  const debouncedFilters = useDebounce(filters, 400);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const hasFilters = Object.values(debouncedFilters).some((v) => v !== '');
      setEvents(
        hasFilters ? await eventsApi.search(debouncedFilters) : await eventsApi.list(),
      );
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    void load();
  }, [load]);

  const setFilter = (key: keyof SearchFilters, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
  };

  const clearFilters = () => setFilters(emptyFilters);
  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  const handleBooked = (booking: Booking) => {
    setBookTarget(null);
    toast('success', `Booked ${booking.tickets} ticket(s) for ${booking.event.name}`);
    void load();
  };

  // Live bill stats from whatever list is on screen.
  const seatsOpen = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
  const minPrice = events.length ? Math.min(...events.map((e) => e.ticketPrice)) : null;

  return (
    <div>
      {/* Marquee band */}
      <div className="overflow-hidden border-b-2 border-ink bg-accent py-2 text-paper-raised" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex shrink-0 items-center">
              {MARQUEE_ITEMS.map((item) => (
                <span key={item} className="eyebrow flex items-center">
                  <span className="px-5">{item}</span>
                  <span className="text-paper-raised/70">·</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 pt-14 pb-10 sm:px-6 lg:px-8">
          <p className="eyebrow reveal text-accent">TicketWave — box office</p>
          <h1
            className="display reveal mt-4 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-6xl"
            style={{ '--i': 1 } as CSSProperties}
          >
            Every great night starts with <em className="text-accent">a ticket</em>.
          </h1>
          <p
            className="reveal mt-5 max-w-xl text-base leading-relaxed text-ink-soft"
            style={{ '--i': 2 } as CSSProperties}
          >
            Concerts, conferences, sports and theatre — search the bill, pick your seats and
            book in seconds.
          </p>
          {user?.role === 'ADMIN' && (
            <p
              className="eyebrow reveal mt-4 text-ink-faint"
              style={{ '--i': 3 } as CSSProperties}
            >
              Staff view — manage the bill from the console; booking is reserved for customers.
            </p>
          )}
        </div>

        {/* Ghost ticket watermark */}
        <div
          className="pointer-events-none absolute top-8 right-6 hidden rotate-[10deg] lg:block xl:right-14"
          aria-hidden="true"
        >
          <div className="w-64 rounded-xl border-2 border-dashed border-ink/20 p-4">
            <p className="eyebrow text-ink/25">Admit one</p>
            <p className="display mt-2 text-2xl font-semibold text-ink/20">Season 2026</p>
            <Barcode seed="ADMIT-ONE-2026" className="mt-4 h-5 text-ink/15" />
          </div>
        </div>
      </section>

      {/* Box office counter — the search panel */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="reveal rounded-xl border-2 border-ink bg-paper-raised shadow-hard-lg" style={{ '--i': 3 } as CSSProperties}>
          <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-ink/25 px-5 py-3">
            <span className="eyebrow text-ink-soft">Box office — search the bill</span>
            <span className="font-mono text-[11px] tracking-wider text-ink-faint">
              {loading ? 'CHECKING…' : `${events.length} ${events.length === 1 ? 'RESULT' : 'RESULTS'}`}
            </span>
          </div>

          <div className="grid gap-x-4 gap-y-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="filter-name" className="eyebrow mb-1.5 block text-ink-soft">
                Event
              </label>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  id="filter-name"
                  type="text"
                  placeholder="Search by name…"
                  value={filters.name}
                  onChange={(e) => setFilter('name', e.target.value)}
                  className="field-input pl-9"
                  aria-label="Search events by name"
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-category" className="eyebrow mb-1.5 block text-ink-soft">
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={(e) => setFilter('category', e.target.value)}
                className="field-input"
                aria-label="Filter by category"
              >
                <option value="">All categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-venue" className="eyebrow mb-1.5 block text-ink-soft">
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                placeholder="Anywhere"
                value={filters.venue}
                onChange={(e) => setFilter('venue', e.target.value)}
                className="field-input"
                aria-label="Search events by venue"
              />
            </div>

            <div>
              <label htmlFor="filter-from" className="eyebrow mb-1.5 block text-ink-soft">
                From
              </label>
              <input
                id="filter-from"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilter('dateFrom', e.target.value)}
                className="field-input"
                aria-label="Date from"
              />
            </div>

            <div>
              <label htmlFor="filter-to" className="eyebrow mb-1.5 block text-ink-soft">
                To
              </label>
              <input
                id="filter-to"
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilter('dateTo', e.target.value)}
                className="field-input"
                aria-label="Date to"
              />
            </div>

            <div>
              <label htmlFor="filter-min" className="eyebrow mb-1.5 block text-ink-soft">
                Min ₹
              </label>
              <input
                id="filter-min"
                type="number"
                min={0}
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => setFilter('minPrice', e.target.value)}
                className="field-input"
                aria-label="Minimum price"
              />
            </div>

            <div>
              <label htmlFor="filter-max" className="eyebrow mb-1.5 block text-ink-soft">
                Max ₹
              </label>
              <input
                id="filter-max"
                type="number"
                min={0}
                placeholder="Any"
                value={filters.maxPrice}
                onChange={(e) => setFilter('maxPrice', e.target.value)}
                className="field-input"
                aria-label="Maximum price"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-ink/25 px-5 py-3">
            <p className="text-xs text-ink-soft">Results update as you type — no submit button needed.</p>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="btn btn-ghost btn-sm shrink-0"
            >
              Reset filters
            </button>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="display text-3xl font-semibold tracking-tight text-ink">On sale now</h2>
          {!loading && events.length > 0 && (
            <p className="eyebrow text-ink-soft">
              {events.length} {events.length === 1 ? 'event' : 'events'} · {seatsOpen} seats open
              {minPrice !== null && ` · from ${formatINR(minPrice)}`}
              {hasActiveFilters && ' · filtered'}
            </p>
          )}
        </div>

        {error ? (
          <div
            className="rounded-xl border-[1.5px] border-danger/40 bg-accent-tint px-4 py-3 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <EventSkeleton key={i} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title="Nothing on sale here"
            description={
              hasActiveFilters
                ? 'No events match this set of filters — loosen one or two and try again.'
                : 'Check back soon — new events are added all the time.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={clearFilters} className="btn btn-primary">
                  Reset filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event, i) => (
              <EventCard key={event.id} event={event} onBook={setBookTarget} index={i} />
            ))}
          </div>
        )}
      </section>

      <BookModal event={bookTarget} onClose={() => setBookTarget(null)} onBooked={handleBooked} />
    </div>
  );
}
