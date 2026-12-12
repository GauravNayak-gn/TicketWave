import { useCallback, useEffect, useState } from 'react';
import type { Event, EventInput } from '../types';
import { eventsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR, localInputToIso, toLocalInputValue } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { Field, inputClasses } from '../components/Field';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { CategoryChip } from '../components/CategoryChip';
import { SeatsBadge } from '../components/SeatsBadge';

interface FormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // datetime-local value
  ticketPrice: string;
  seatsAvailable: string;
}

const emptyForm: FormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

type Editing = { mode: 'create' } | { mode: 'edit'; event: Event } | null;
type SeatsTarget = { event: Event; seats: string } | null;
type DeleteTarget = Event | null;

export default function AdminEvents() {
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<Editing>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState<SeatsTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setEvents(await eventsApi.list());
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError('');
    setEditing({ mode: 'create' });
  };

  const openEdit = (event: Event) => {
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInputValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setFormError('');
    setEditing({ mode: 'edit', event });
  };

  const setField = (key: keyof FormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const saveEvent = async () => {
    if (!editing) return;
    setSaving(true);
    setFormError('');
    const payload: Partial<EventInput> = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };
    if (form.dateTime) payload.dateTime = localInputToIso(form.dateTime);
    try {
      const saved =
        editing.mode === 'create'
          ? await eventsApi.create(payload as EventInput)
          : await eventsApi.update(editing.event.id, payload);
      toast('success', `Event "${saved.name}" ${editing.mode === 'create' ? 'created' : 'updated'}`);
      setEditing(null);
      await load();
    } catch (e) {
      setFormError(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  const openAddSeats = (event: Event) => setSeatsTarget({ event, seats: '50' });

  const confirmAddSeats = async () => {
    if (!seatsTarget) return;
    setBusy(true);
    try {
      const updated = await eventsApi.addSeats(seatsTarget.event.id, Number(seatsTarget.seats));
      toast('success', `${seatsTarget.seats} seats added — ${updated.name} now has ${updated.seatsAvailable}`);
      setSeatsTarget(null);
      await load();
    } catch (e) {
      toast('error', apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await eventsApi.remove(deleteTarget.id);
      toast('success', `Event "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      toast('error', apiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Event administration</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, update and remove events, and top up seat capacity.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          + Add event
        </button>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        {error ? (
          <div className="px-5 py-4 text-sm text-red-700" role="alert">
            {error}
          </div>
        ) : loading ? (
          <PageLoader />
        ) : events.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No events yet" description="Create your first event to get started." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Date &amp; time</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Seats</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{event.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <span className="font-mono">{event.eventCode}</span> · {event.venue}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <CategoryChip category={event.category} />
                    </td>
                    <td className="px-5 py-4 text-slate-600">{formatDateTime(event.dateTime)}</td>
                    <td className="px-5 py-4 font-medium text-slate-900">{formatINR(event.ticketPrice)}</td>
                    <td className="px-5 py-4">
                      <SeatsBadge seats={event.seatsAvailable} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(event)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openAddSeats(event)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / edit dialog */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.mode === 'edit' ? 'Edit event' : 'Add event'}
        maxWidth="max-w-lg"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field
              label="Event name"
              id="event-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
            />
          </div>
          <Field
            label="Event code (unique)"
            id="event-code"
            type="text"
            required
            placeholder="ARIJIT-LIVE-26"
            value={form.eventCode}
            onChange={(e) => setField('eventCode', e.target.value)}
          />
          <div>
            <label htmlFor="event-category" className="mb-1 block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="event-category"
              className={inputClasses}
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Field
              label="Venue"
              id="event-venue"
              type="text"
              required
              placeholder="DY Patil Stadium, Navi Mumbai"
              value={form.venue}
              onChange={(e) => setField('venue', e.target.value)}
            />
          </div>
          <Field
            label="Date & time"
            id="event-date"
            type="datetime-local"
            required
            value={form.dateTime}
            onChange={(e) => setField('dateTime', e.target.value)}
          />
          <Field
            label="Ticket price (₹)"
            id="event-price"
            type="number"
            min={1}
            required
            value={form.ticketPrice}
            onChange={(e) => setField('ticketPrice', e.target.value)}
          />
          <Field
            label="Seats available"
            id="event-seats"
            type="number"
            min={1}
            required
            value={form.seatsAvailable}
            onChange={(e) => setField('seatsAvailable', e.target.value)}
          />
        </div>

        {formError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {formError}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveEvent}
            disabled={saving}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? 'Saving…' : editing?.mode === 'edit' ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </Modal>

      {/* Add seats dialog */}
      <Modal open={!!seatsTarget} onClose={() => setSeatsTarget(null)} title="Add seats">
        {seatsTarget && (
          <>
            <p className="text-sm text-slate-600">
              Add seats to <span className="font-semibold">{seatsTarget.event.name}</span> (currently{' '}
              {seatsTarget.event.seatsAvailable} available).
            </p>
            <div className="mt-4">
              <Field
                label="Seats to add"
                id="seats-to-add"
                type="number"
                min={1}
                value={seatsTarget.seats}
                onChange={(e) => setSeatsTarget({ ...seatsTarget, seats: e.target.value })}
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setSeatsTarget(null)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAddSeats}
                disabled={busy}
                className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
              >
                {busy ? 'Adding…' : 'Add seats'}
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* Delete confirmation */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete event?">
        {deleteTarget && (
          <>
            <p className="text-sm text-slate-600">
              Permanently delete <span className="font-semibold">{deleteTarget.name}</span>? All bookings for
              this event are removed too. This cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Keep event
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busy}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60"
              >
                {busy ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
