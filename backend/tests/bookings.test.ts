import { prisma } from '../src/lib/prisma';
import { api, auth, createEvent, createEventInDb, futureDate, pastDate, registerUser, resetDatabase } from './helpers';

beforeEach(resetDatabase);

describe('POST /api/events/:id/book', () => {
  it('books tickets, decrements seats and stores the total price', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { ticketPrice: 500, seatsAvailable: 100 });
    const { token: user } = await registerUser();

    const res = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      tickets: 2,
      totalPrice: 1000, // ticket price at booking time * tickets
      status: 'CONFIRMED',
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.bookedAt).toBeDefined();

    const list = await api.get('/api/events').set(auth(user));
    expect(list.body[0].seatsAvailable).toBe(98);
  });

  it('rejects fractional ticket counts with 400', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const { token: user } = await registerUser();

    const res = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1.5 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/whole number/i);
  });

  it('rejects zero or negative ticket counts with 400', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const { token: user } = await registerUser();

    for (const tickets of [0, -2]) {
      const res = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets });
      expect(res.status).toBe(400);
    }
  });

  it('rejects ticket counts above the seats available and leaves seats unchanged', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 5 });
    const { token: user } = await registerUser();

    const res = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 6 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not enough seats/i);

    const list = await api.get('/api/events').set(auth(user));
    expect(list.body[0].seatsAvailable).toBe(5); // unchanged
  });

  it('rejects bookings for an event that has already started', async () => {
    const pastEvent = await createEventInDb({ seatsAvailable: 10, dateTime: pastDate(1) });
    const { token: user } = await registerUser();

    const res = await api.post(`/api/events/${pastEvent.id}/book`).set(auth(user)).send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already started/i);
  });

  it('returns 404 for an unknown event', async () => {
    const { token: user } = await registerUser();
    const res = await api.post('/api/events/does-not-exist/book').set(auth(user)).send({ tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('requires authentication with 401', async () => {
    const res = await api.post('/api/events/whatever/book').send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('never oversells the last seats under concurrent bookings', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 1 });
    const userA = await registerUser({ name: 'User A' });
    const userB = await registerUser({ name: 'User B', email: `b-${Date.now()}@example.com` });

    // Both users race for the single remaining seat.
    const results = await Promise.allSettled([
      api.post(`/api/events/${event.id}/book`).set(auth(userA.token)).send({ tickets: 1 }),
      api.post(`/api/events/${event.id}/book`).set(auth(userB.token)).send({ tickets: 1 }),
    ]);
    const responses = results.map((r) => (r.status === 'fulfilled' ? r.value : null)) as any[];

    const successes = responses.filter((r) => r && r.status === 201);
    const failures = responses.filter((r) => r && r.status === 400);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);

    const list = await api.get('/api/events').set(auth(userA.token));
    expect(list.body[0].seatsAvailable).toBe(0);
  });
});

describe('GET /api/bookings/me', () => {
  it("lists the logged-in user's bookings with event details, newest first", async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const eventA = await createEvent(admin, { name: 'Event A', dateTime: futureDate(2) });
    const eventB = await createEvent(admin, { name: 'Event B', dateTime: futureDate(3) });
    const { token: user } = await registerUser();

    await api.post(`/api/events/${eventB.id}/book`).set(auth(user)).send({ tickets: 1 });
    await api.post(`/api/events/${eventA.id}/book`).set(auth(user)).send({ tickets: 3 });

    const res = await api.get('/api/bookings/me').set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].event.name).toBe('Event A'); // most recent booking first
    expect(res.body[0].tickets).toBe(3);
    expect(res.body[0].event.id).toBe(eventA.id);
  });

  it("does not leak other users' bookings", async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, {});
    const mine = await registerUser();
    const theirs = await registerUser();

    await api.post(`/api/events/${event.id}/book`).set(auth(theirs.token)).send({ tickets: 2 });

    const res = await api.get('/api/bookings/me').set(auth(mine.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('requires authentication with 401', async () => {
    const res = await api.get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and returns the tickets to seats available', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10, ticketPrice: 300 });
    const { token: user } = await registerUser();

    const booked = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 4 });

    const res = await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user));

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CANCELLED');
    expect(res.body.cancelledAt).toBeDefined();

    const list = await api.get('/api/events').set(auth(user));
    expect(list.body[0].seatsAvailable).toBe(10); // tickets returned
  });

  it('forbids cancelling someone else’s booking with 403', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const owner = await registerUser();
    const attacker = await registerUser();

    const booked = await api
      .post(`/api/events/${event.id}/book`)
      .set(auth(owner.token))
      .send({ tickets: 1 });

    const res = await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(attacker.token));

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/your own bookings/i);
  });

  it('even admins cannot cancel bookings they did not make', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const owner = await registerUser();

    const booked = await api
      .post(`/api/events/${event.id}/book`)
      .set(auth(owner.token))
      .send({ tickets: 1 });

    const res = await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(admin));

    expect(res.status).toBe(403);
  });

  it('refuses to cancel a booking twice with 400', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const { token: user } = await registerUser();

    const booked = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1 });
    await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user));

    const res = await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user));

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already been cancelled/i);
  });

  it('does not return seats twice when a cancellation is retried', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const { token: user } = await registerUser();

    const booked = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 3 });
    await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user));
    await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user)); // second attempt

    const list = await api.get('/api/events').set(auth(user));
    expect(list.body[0].seatsAvailable).toBe(10); // still 10, not 13
  });

  it('refuses to cancel after the event has started with 400', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, { seatsAvailable: 10 });
    const { token: user } = await registerUser();

    const booked = await api.post(`/api/events/${event.id}/book`).set(auth(user)).send({ tickets: 1 });

    // Force the event into the past to make time pass deterministically.
    await prisma.event.update({
      where: { id: event.id },
      data: { dateTime: pastDate(1) },
    });

    const res = await api.post(`/api/bookings/${booked.body.id}/cancel`).set(auth(user));

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/no longer be cancelled|already started/i);
  });

  it('returns 404 for an unknown booking id', async () => {
    const { token: user } = await registerUser();
    const res = await api.post('/api/bookings/does-not-exist/cancel').set(auth(user));
    expect(res.status).toBe(404);
  });

  it('requires authentication with 401', async () => {
    const res = await api.post('/api/bookings/whatever/cancel');
    expect(res.status).toBe(401);
  });
});
