import { useCallback, useEffect, useState } from 'react';
import type { Booking, Event } from '../types';
import { emptyFilters, eventsApi } from '../api/endpoints';
import type { SearchFilters } from '../api/endpoints';
import { apiError } from '../api/client';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { EmptyState } from '../components/EmptyState';
import { SearchIcon } from '../components/icons';

const inputOnGlass =
  'w-full rounded-lg border border-white/20 bg-white/90 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/50';

function EventSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between">
        <div className="h-5 w-20 rounded-full bg-slate-200" />
        <div className="h-3 w-16 rounded bg-slate-100" />
      </div>
      <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
      <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
      <div className="mt-3 h-3 w-2/3 rounded bg-slate-100" />
      <div className="mt-6 flex items-end justify-between">
        <div className="h-6 w-16 rounded bg-slate-200" />
        <div className="h-9 w-24 rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export default function Dashboard() {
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

  return (
    <div>
      {/* Hero + search band */}
      <section className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">Discover events near you</h1>
          <p className="mt-1.5 text-indigo-100">
            Concerts, conferences, sports and theatre — book your seats in seconds.
          </p>

          <div className="mt-6 grid gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative sm:col-span-2 lg:col-span-2">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by event name…"
                value={filters.name}
                onChange={(e) => setFilter('name', e.target.value)}
                className={`${inputOnGlass} pl-9`}
                aria-label="Search events by name"
              />
            </div>
            <select
              value={filters.category}
              onChange={(e) => setFilter('category', e.target.value)}
              className={inputOnGlass}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input
              type="text"
              placeholder="Venue"
              value={filters.venue}
              onChange={(e) => setFilter('venue', e.target.value)}
              className={inputOnGlass}
              aria-label="Search events by venue"
            />
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilter('dateFrom', e.target.value)}
              className={inputOnGlass}
              aria-label="Date from"
            />
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilter('dateTo', e.target.value)}
              className={inputOnGlass}
              aria-label="Date to"
            />
            <input
              type="number"
              min={0}
              placeholder="Min price ₹"
              value={filters.minPrice}
              onChange={(e) => setFilter('minPrice', e.target.value)}
              className={inputOnGlass}
              aria-label="Minimum price"
            />
            <input
              type="number"
              min={0}
              placeholder="Max price ₹"
              value={filters.maxPrice}
              onChange={(e) => setFilter('maxPrice', e.target.value)}
              className={inputOnGlass}
              aria-label="Maximum price"
            />
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="rounded-lg bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 disabled:opacity-40"
            >
              Clear filters
            </button>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">
            Upcoming events{' '}
            {!loading && (
              <span className="ml-1 text-sm font-normal text-slate-400">
                ({events.length} {events.length === 1 ? 'event' : 'events'})
              </span>
            )}
          </h2>
          {hasActiveFilters && !loading && (
            <span className="text-sm text-slate-500">Showing filtered results</span>
          )}
        </div>

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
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
            title="No events found"
            description={
              hasActiveFilters
                ? 'Try adjusting or clearing your filters.'
                : 'Check back soon — new events are added all the time.'
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setBookTarget} />
            ))}
          </div>
        )}
      </section>

      <BookModal event={bookTarget} onClose={() => setBookTarget(null)} onBooked={handleBooked} />
    </div>
  );
}
