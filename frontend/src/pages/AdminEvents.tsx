import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Event, EventInput } from '../types';
import { eventsApi } from '../api/endpoints';
import { apiError } from '../api/client';
import { formatDateTime, formatINR, localInputToIso, toLocalInputValue } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { Field } from '../components/Field';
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

  const seatsOpen = events.reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="reveal flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-accent">Administration</p>
          <h1 className="display mt-3 text-4xl font-semibold tracking-tight text-ink">
            Box office console
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            Create, update and remove events, and top up seat capacity. Changes are live on the
            public bill immediately.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-accent">
          Add event
        </button>
      </div>

      {/* Ledger strip */}
      {!loading && events.length > 0 && (
        <p className="eyebrow reveal mt-8 text-ink-soft" style={{ '--i': 1 } as CSSProperties}>
          {events.length} events on the bill · {seatsOpen} seats open
        </p>
      )}

      <div
        className="reveal mt-3 overflow-hidden rounded-xl border-2 border-ink bg-paper-raised shadow-hard"
        style={{ '--i': 2 } as CSSProperties}
      >
        {error ? (
          <div className="px-5 py-4 text-sm font-medium text-danger" role="alert">
            {error}
          </div>
        ) : loading ? (
          <PageLoader label="Opening the ledger…" />
        ) : events.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No events yet" description="Create your first event to get started." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b-2 border-ink/15 text-left">
                  {['Event', 'Category', 'Date & time', 'Price', 'Seats', ''].map((h, i) => (
                    <th
                      key={i}
                      className={`eyebrow px-5 py-3.5 text-ink-faint ${i === 5 ? 'text-right' : ''}`}
                    >
                      {h || 'Actions'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-ink/10 transition-colors last:border-b-0 hover:bg-paper"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{event.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-faint">
                        {event.eventCode} · {event.venue}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <CategoryChip category={event.category} />
                    </td>
                    <td className="px-5 py-4 font-mono text-xs whitespace-nowrap text-ink-soft">
                      {formatDateTime(event.dateTime)}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs font-medium text-ink">
                      {formatINR(event.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <SeatsBadge seats={event.seatsAvailable} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(event)}
                          className="btn btn-ghost btn-sm"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openAddSeats(event)}
                          className="btn btn-ghost btn-sm text-ok hover:bg-ok hover:text-paper-raised"
                        >
                          + Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="btn btn-danger btn-sm"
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
            <label htmlFor="event-category" className="eyebrow mb-1.5 block text-ink-soft">
              Category
            </label>
            <select
              id="event-category"
              className="field-input"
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
          <p
            className="mt-4 rounded-lg border-[1.5px] border-danger/40 bg-accent-tint px-3 py-2 text-sm font-medium text-danger"
            role="alert"
          >
            {formError}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost flex-1">
            Cancel
          </button>
          <button type="button" onClick={saveEvent} disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Saving…' : editing?.mode === 'edit' ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </Modal>

      {/* Add seats dialog */}
      <Modal open={!!seatsTarget} onClose={() => setSeatsTarget(null)} title="Add seats">
        {seatsTarget && (
          <>
            <p className="text-sm leading-relaxed text-ink-soft">
              Add seats to <span className="font-semibold text-ink">{seatsTarget.event.name}</span>{' '}
              (currently {seatsTarget.event.seatsAvailable} available).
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
                className="btn btn-ghost flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAddSeats}
                disabled={busy}
                className="btn btn-primary flex-1"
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
            <p className="text-sm leading-relaxed text-ink-soft">
              Permanently delete <span className="font-semibold text-ink">{deleteTarget.name}</span>?
              All bookings for this event are removed too. This cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn btn-ghost flex-1"
              >
                Keep event
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busy}
                className="btn btn-accent flex-1"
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
